/*
 * YaGe-MatrixDesk POSIX Fury Core Launcher (macOS / Linux)
 *
 * Implements the exact upstream Fury carrier contract (`platform-rs/src/carrier.rs`):
 *   1. Reads persona JSON from stdin (never placed on command line or disk path).
 *   2. Creates a 0600 temp file in $TMPDIR, unlinks it BEFORE writing (zero race window),
 *      writes JSON bytes, and rewinds to offset 0.
 *   3. Forks child, dup2()s the anonymous descriptor onto fd 3 (clearing FD_CLOEXEC),
 *      appends "--fury-fp-fd=3" to child argv, and execv()s the Fury Chromium binary.
 *   4. Prints "FURY_CHILD_PID=<pid>\n" to stdout and waits for child exit.
 *
 * Usage:
 *   fury-launcher <exePath> -- <arg1> <arg2> ...
 *
 * Compile (macOS arm64):
 *   clang -O2 -Wall -Wextra -arch arm64 native/fury-launcher-unix.c -o fury-launcher
 */

#include <errno.h>
#include <fcntl.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <sys/wait.h>
#include <unistd.h>

static volatile pid_t g_child_pid = 0;

static void forward_signal(int sig) {
    if (g_child_pid > 0) {
        kill(g_child_pid, sig);
    }
}

static int read_all_stdin(unsigned char **out_buf, size_t *out_len) {
    size_t cap = 65536;
    size_t len = 0;
    unsigned char *buf = (unsigned char *)malloc(cap);
    if (!buf) return -1;

    for (;;) {
        if (len == cap) {
            if (cap > 32 * 1024 * 1024) {
                free(buf);
                return -1;
            }
            cap *= 2;
            unsigned char *nb = (unsigned char *)realloc(buf, cap);
            if (!nb) {
                free(buf);
                return -1;
            }
            buf = nb;
        }
        ssize_t n = read(STDIN_FILENO, buf + len, cap - len);
        if (n < 0) {
            if (errno == EINTR) continue;
            free(buf);
            return -1;
        }
        if (n == 0) break;
        len += (size_t)n;
    }
    *out_buf = buf;
    *out_len = len;
    return 0;
}

static int write_all_fd(int fd, const unsigned char *buf, size_t len) {
    size_t off = 0;
    while (off < len) {
        ssize_t n = write(fd, buf + off, len - off);
        if (n < 0) {
            if (errno == EINTR) continue;
            return -1;
        }
        off += (size_t)n;
    }
    return 0;
}

int main(int argc, char **argv) {
    if (argc < 2) {
        fprintf(stderr, "usage: fury-launcher <exePath> [-- <args...>]\n");
        return 2;
    }

    const char *exe_path = argv[1];
    int arg_start = 2;
    if (argc >= 3 && strcmp(argv[2], "--") == 0) {
        arg_start = 3;
    }

    unsigned char *cfg_buf = NULL;
    size_t cfg_len = 0;
    if (read_all_stdin(&cfg_buf, &cfg_len) != 0 || cfg_len == 0) {
        fprintf(stderr, "fury-launcher: failed to read persona JSON from stdin\n");
        free(cfg_buf);
        return 3;
    }

    const char *tmp_dir = getenv("TMPDIR");
    if (!tmp_dir || !tmp_dir[0]) tmp_dir = "/tmp";
    size_t dir_len = strlen(tmp_dir);
    while (dir_len > 1 && tmp_dir[dir_len - 1] == '/') dir_len--;

    char tmpl[1024];
    int written = snprintf(tmpl, sizeof(tmpl), "%.*s/fury-fp-XXXXXX", (int)dir_len, tmp_dir);
    if (written <= 0 || (size_t)written >= sizeof(tmpl)) {
        fprintf(stderr, "fury-launcher: TMPDIR path too long\n");
        free(cfg_buf);
        return 4;
    }

    mode_t old_umask = umask(0077);
    int carrier_fd = mkstemp(tmpl);
    umask(old_umask);
    if (carrier_fd < 0) {
        perror("fury-launcher: mkstemp");
        free(cfg_buf);
        return 5;
    }

    /* Unlink immediately BEFORE writing so no other process can ever open it by name */
    if (unlink(tmpl) != 0) {
        perror("fury-launcher: unlink");
        close(carrier_fd);
        free(cfg_buf);
        return 6;
    }

    if (write_all_fd(carrier_fd, cfg_buf, cfg_len) != 0 || lseek(carrier_fd, 0, SEEK_SET) != 0) {
        perror("fury-launcher: write/lseek");
        close(carrier_fd);
        free(cfg_buf);
        return 7;
    }
    free(cfg_buf);

    /* Ensure carrier_fd stays out of slot 3 before fork if needed, or handle cleanly in child */
    int child_extra = argc - arg_start;
    char **child_argv = (char **)calloc((size_t)(child_extra + 3), sizeof(char *));
    if (!child_argv) {
        close(carrier_fd);
        return 8;
    }
    int idx = 0;
    child_argv[idx++] = (char *)exe_path;
    for (int i = arg_start; i < argc; i++) {
        child_argv[idx++] = argv[i];
    }
    child_argv[idx++] = (char *)"--fury-fp-fd=3";
    child_argv[idx] = NULL;

    pid_t pid = fork();
    if (pid < 0) {
        perror("fury-launcher: fork");
        close(carrier_fd);
        free(child_argv);
        return 9;
    }

    if (pid == 0) {
        /* Child process: place anonymous carrier file on fd 3 (non-CLOEXEC) */
        if (carrier_fd != 3) {
            if (dup2(carrier_fd, 3) < 0) {
                perror("fury-launcher: dup2(3)");
                _exit(126);
            }
            close(carrier_fd);
        } else {
            int flags = fcntl(3, F_GETFD);
            if (flags >= 0) {
                fcntl(3, F_SETFD, flags & ~FD_CLOEXEC);
            }
        }
        int devnull_r = open("/dev/null", O_RDONLY);
        if (devnull_r >= 0) {
            if (devnull_r != STDIN_FILENO) {
                dup2(devnull_r, STDIN_FILENO);
                close(devnull_r);
            }
        }
        int devnull_w = open("/dev/null", O_WRONLY);
        if (devnull_w >= 0) {
            dup2(devnull_w, STDOUT_FILENO);
            dup2(devnull_w, STDERR_FILENO);
            if (devnull_w != STDOUT_FILENO && devnull_w != STDERR_FILENO) {
                close(devnull_w);
            }
        }
        execv(exe_path, child_argv);
        perror("fury-launcher: execv");
        _exit(127);
    }

    /* Parent process */
    close(carrier_fd);
    free(child_argv);

    g_child_pid = pid;
    signal(SIGTERM, forward_signal);
    signal(SIGINT, forward_signal);

    printf("FURY_CHILD_PID=%d\n", (int)pid);
    fflush(stdout);

    int status = 0;
    while (waitpid(pid, &status, 0) < 0) {
        if (errno == EINTR) continue;
        return 10;
    }
    if (WIFEXITED(status)) return WEXITSTATUS(status);
    if (WIFSIGNALED(status)) return 128 + WTERMSIG(status);
    return 0;
}
