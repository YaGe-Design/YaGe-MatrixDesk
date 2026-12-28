/*
 * YaGe-MatrixDesk Windows Fury Core Launcher
 *
 * Implements the exact upstream Fury Windows carrier contract (`platform-rs/src/carrier.rs`):
 *   1. Reads persona JSON from stdin.
 *   2. Creates an inheritable, share-mode-0, DELETE_ON_CLOSE temp file handle.
 *   3. Writes JSON bytes, rewinds to offset 0, appends "--fury-fp-file-handle=<HANDLE>".
 *   4. Spawns Fury Chrome with bInheritHandles = TRUE (and Job Object cleanup),
 *      prints "FURY_CHILD_PID=<pid>\n", and waits for child exit.
 *
 * Compile (MinGW-w64):
 *   gcc -O2 -Wall -municode -static native/fury-launcher-win.c -o fury-launcher.exe
 */

#ifndef _WIN32_WINNT
#define _WIN32_WINNT 0x0601
#endif
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int read_all_stdin(unsigned char **out_buf, size_t *out_len) {
    HANDLE hIn = GetStdHandle(STD_INPUT_HANDLE);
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
        DWORD got = 0;
        BOOL ok = ReadFile(hIn, buf + len, (DWORD)(cap - len), &got, NULL);
        if (!ok) {
            DWORD err = GetLastError();
            if (err == ERROR_BROKEN_PIPE) break;
            free(buf);
            return -1;
        }
        if (got == 0) break;
        len += (size_t)got;
    }
    *out_buf = buf;
    *out_len = len;
    return 0;
}

static int append_quoted_arg(wchar_t **buf, size_t *len, size_t *cap, const wchar_t *arg) {
    int need_quotes = (*arg == L'\0');
    for (const wchar_t *p = arg; *p; p++) {
        if (*p == L' ' || *p == L'\t' || *p == L'"') {
            need_quotes = 1;
            break;
        }
    }
    size_t worst = wcslen(arg) * 2 + 4;
    if (*len + worst + 2 >= *cap) {
        size_t new_cap = (*len + worst + 256) * 2;
        if (new_cap > 32767) new_cap = 32767;
        if (*len + worst + 2 >= new_cap) return -1;
        wchar_t *nb = (wchar_t *)realloc(*buf, new_cap * sizeof(wchar_t));
        if (!nb) return -1;
        *buf = nb;
        *cap = new_cap;
    }
    if (*len > 0) (*buf)[(*len)++] = L' ';
    if (!need_quotes) {
        while (*arg) (*buf)[(*len)++] = *arg++;
        (*buf)[*len] = L'\0';
        return 0;
    }
    (*buf)[(*len)++] = L'"';
    for (const wchar_t *p = arg; *p; p++) {
        size_t bs = 0;
        while (*p == L'\\') { bs++; p++; }
        if (*p == L'\0') {
            for (size_t i = 0; i < bs * 2; i++) (*buf)[(*len)++] = L'\\';
            break;
        } else if (*p == L'"') {
            for (size_t i = 0; i < bs * 2 + 1; i++) (*buf)[(*len)++] = L'\\';
            (*buf)[(*len)++] = L'"';
        } else {
            for (size_t i = 0; i < bs; i++) (*buf)[(*len)++] = L'\\';
            (*buf)[(*len)++] = *p;
        }
    }
    (*buf)[(*len)++] = L'"';
    (*buf)[*len] = L'\0';
    return 0;
}

int wmain(int argc, wchar_t **argv) {
    if (argc < 2) {
        fwprintf(stderr, L"usage: fury-launcher <exePath> [-- <args...>]\n");
        return 2;
    }
    const wchar_t *exe_path = argv[1];
    int arg_start = 2;
    if (argc >= 3 && wcscmp(argv[2], L"--") == 0) {
        arg_start = 3;
    }

    unsigned char *cfg_buf = NULL;
    size_t cfg_len = 0;
    if (read_all_stdin(&cfg_buf, &cfg_len) != 0 || cfg_len == 0) {
        fwprintf(stderr, L"fury-launcher: failed to read persona JSON from stdin\n");
        free(cfg_buf);
        return 3;
    }

    wchar_t tmp_dir[MAX_PATH];
    DWORD tlen = GetTempPathW(MAX_PATH, tmp_dir);
    if (tlen == 0 || tlen >= MAX_PATH) {
        free(cfg_buf);
        return 4;
    }
    wchar_t tmp_file[MAX_PATH];
    int n = _snwprintf(tmp_file, MAX_PATH - 1, L"%lsfury-fp-%lu-%lu.tmp", tmp_dir, (unsigned long)GetCurrentProcessId(), (unsigned long)GetTickCount());
    tmp_file[MAX_PATH - 1] = L'\0';
    if (n <= 0 || n >= MAX_PATH - 1) {
        free(cfg_buf);
        return 4;
    }

    SECURITY_ATTRIBUTES sa;
    ZeroMemory(&sa, sizeof(sa));
    sa.nLength = sizeof(sa);
    sa.bInheritHandle = TRUE;

    HANDLE hFile = CreateFileW(
        tmp_file,
        GENERIC_READ | GENERIC_WRITE | DELETE,
        0,
        &sa,
        CREATE_NEW,
        FILE_ATTRIBUTE_TEMPORARY | FILE_FLAG_DELETE_ON_CLOSE,
        NULL
    );
    if (hFile == INVALID_HANDLE_VALUE) {
        fwprintf(stderr, L"fury-launcher: CreateFileW failed (%lu)\n", (unsigned long)GetLastError());
        free(cfg_buf);
        return 5;
    }

    size_t off = 0;
    while (off < cfg_len) {
        DWORD chunk = (cfg_len - off) > 65536 ? 65536 : (DWORD)(cfg_len - off);
        DWORD written = 0;
        if (!WriteFile(hFile, cfg_buf + off, chunk, &written, NULL) || written == 0) {
            CloseHandle(hFile);
            free(cfg_buf);
            return 6;
        }
        off += (size_t)written;
    }
    free(cfg_buf);
    if (SetFilePointer(hFile, 0, NULL, FILE_BEGIN) == INVALID_SET_FILE_POINTER && GetLastError() != NO_ERROR) {
        CloseHandle(hFile);
        return 6;
    }

    size_t cmd_cap = 4096, cmd_len = 0;
    wchar_t *cmdline = (wchar_t *)calloc(cmd_cap, sizeof(wchar_t));
    if (!cmdline) {
        CloseHandle(hFile);
        return 6;
    }
    if (append_quoted_arg(&cmdline, &cmd_len, &cmd_cap, exe_path) != 0) {
        CloseHandle(hFile);
        free(cmdline);
        return 6;
    }
    for (int i = arg_start; i < argc; i++) {
        if (append_quoted_arg(&cmdline, &cmd_len, &cmd_cap, argv[i]) != 0) {
            CloseHandle(hFile);
            free(cmdline);
            return 6;
        }
    }
    wchar_t handle_flag[96];
    _snwprintf(handle_flag, 95, L"--fury-fp-file-handle=%lu", (unsigned long)(uintptr_t)hFile);
    handle_flag[95] = L'\0';
    if (append_quoted_arg(&cmdline, &cmd_len, &cmd_cap, handle_flag) != 0) {
        CloseHandle(hFile);
        free(cmdline);
        return 6;
    }

    HANDLE hJob = CreateJobObjectW(NULL, NULL);
    if (hJob) {
        JOBOBJECT_EXTENDED_LIMIT_INFORMATION jeli;
        ZeroMemory(&jeli, sizeof(jeli));
        jeli.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
        SetInformationJobObject(hJob, JobObjectExtendedLimitInformation, &jeli, sizeof(jeli));
    }

    STARTUPINFOW si;
    PROCESS_INFORMATION pi;
    ZeroMemory(&si, sizeof(si));
    ZeroMemory(&pi, sizeof(pi));
    si.cb = sizeof(si);

    BOOL ok = CreateProcessW(exe_path, cmdline, NULL, NULL, TRUE, 0, NULL, NULL, &si, &pi);
    DWORD err = ok ? 0 : GetLastError();
    CloseHandle(hFile);
    free(cmdline);

    if (!ok) {
        if (hJob) CloseHandle(hJob);
        fwprintf(stderr, L"fury-launcher: CreateProcessW failed (%lu)\n", (unsigned long)err);
        return 7;
    }

    if (hJob) AssignProcessToJobObject(hJob, pi.hProcess);

    printf("FURY_CHILD_PID=%lu\n", (unsigned long)pi.dwProcessId);
    fflush(stdout);

    WaitForSingleObject(pi.hProcess, INFINITE);
    DWORD exitCode = 0;
    GetExitCodeProcess(pi.hProcess, &exitCode);
    CloseHandle(pi.hThread);
    CloseHandle(pi.hProcess);
    if (hJob) CloseHandle(hJob);
    return (int)exitCode;
}
