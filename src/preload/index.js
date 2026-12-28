// src/preload/index.ts
var import_electron = require("electron");
var call = (channel, ...args) => import_electron.ipcRenderer.invoke(channel, ...args);
var api = {
  app: {
    info: () => call("app:info"),
    openDataDir: () => call("app:openDataDir"),
    openLogDir: () => call("app:openLogDir"),
    openBackupDir: () => call("app:openBackupDir"),
    reload: () => call("app:reload")
  },
  window: {
    minimize: () => call("window:minimize"),
    maximize: () => call("window:maximize"),
    close: () => call("window:close"),
    setSize: (w, h) => call("window:setSize", w, h)
  },
  env: {
    list: (filter) => call("env:list", filter || {}),
    get: (id) => call("env:get", id),
    create: (input) => call("env:create", input),
    update: (id, patch) => call("env:update", id, patch),
    delete: (id) => call("env:delete", id),
    restore: (id) => call("env:restore", id),
    destroy: (id) => call("env:destroy", id),
    duplicate: (id) => call("env:duplicate", id),
    start: (id) => call("env:start", id),
    checkProxy: (id) => call("env:checkProxy", id),
    stop: (id) => call("env:stop", id),
    stopAll: () => call("env:stopAll")
  },
  profiles: {
    list: (filter) => call("env:list", filter || {}),
    get: (id) => call("env:get", id),
    create: (input) => call("env:create", input),
    update: (id, patch) => call("env:update", id, patch),
    archive: (id) => call("env:delete", id),
    start: (id) => call("env:start", id),
    stop: (id) => call("env:stop", id),
    duplicate: (id) => call("env:duplicate", id)
  },
  groups: {
    list: () => call("group:list"),
    create: (name) => call("group:create", name),
    rename: (id, name) => call("group:rename", id, name),
    remove: (id) => call("group:remove", id)
  },
  proxies: {
    list: () => call("proxy:list"),
    save: (input) => call("proxy:save", input),
    remove: (id) => call("proxy:remove", id),
    check: (id) => call("proxy:check", id),
    checkDirect: () => call("proxy:checkDirect"),
    collisions: () => call("proxy:collisions")
  },
  fingerprint: {
    options: () => call("fingerprint:options"),
    generate: (seed) => call("fingerprint:generate", seed),
    create: (input) => call("env:create", input)
  },
  settings: {
    get: () => call("settings:get"),
    set: (patch) => call("settings:set", patch)
  },
  accounts: {
    list: () => call("account:list"),
    save: (input) => call("account:save", input),
    remove: (id) => call("account:remove", id)
  },
  appcenter: {
    list: () => call("appc:list"),
    save: (input) => call("appc:save", input),
    remove: (id) => call("appc:remove", id),
    byEnv: (envId) => call("appc:byEnv", envId),
    install: (envId, appId) => call("appc:install", envId, appId),
    uninstall: (envId, appId) => call("appc:uninstall", envId, appId)
  },
  extensions: {
    list: () => call("ext:list"),
    addDir: () => call("ext:addDir"),
    remove: (id) => call("ext:remove", id)
  },
  members: {
    list: () => call("member:list"),
    save: (input) => call("member:save", input),
    remove: (id) => call("member:remove", id)
  },
  automations: {
    list: () => call("auto:list"),
    save: (input) => call("auto:save", input),
    remove: (id) => call("auto:remove", id),
    run: (id) => call("auto:run", id)
  },
  ai: {
    snapshot: (envId, opts) => call("ai:snapshot", envId, opts || {}),
    act: (envId, action) => call("ai:act", envId, action || {}),
    screenshot: (envId) => call("ai:screenshot", envId),
    workflow: (envId, workflow, params) => call("ai:workflow", envId, workflow, params || {}),
    mcpConfig: () => call("ai:mcpConfig"),
    pickFile: (title, extensions) => call("ai:pickFile", title, extensions)
  },
  runlogs: {
    list: (limit) => call("runlog:list", limit),
    clear: () => call("runlog:clear")
  },
  tags: {
    list: () => call("tag:list"),
    save: (input) => call("tag:save", input),
    remove: (id) => call("tag:remove", id)
  },
  bulk: {
    tags: (ids, tags, mode) => call("env:bulkTags", ids, tags, mode || "add"),
    group: (ids, groupId) => call("env:bulkGroup", ids, groupId),
    proxy: (ids, proxyId) => call("env:bulkProxy", ids, proxyId),
    extensions: (ids, extIds, mode) => call("env:bulkExtensions", ids, extIds, mode || "add"),
    lock: (ids, locked) => call("env:setLock", ids, locked)
  },
  system: {
    backupDb: (reason) => call("system:backupDb", reason || "manual"),
    listBackups: () => call("system:listBackups"),
    resources: () => call("system:resources"),
    repairSecurity: () => call("system:repairSecurity")
  },
  media: {
    download: (opts) => call("media:download", opts || {}),
    scanTab: (envId, opts) => call("media:scanTab", envId, opts || {}),
    activeTabs: () => call("media:activeTabs"),
    openDir: () => call("media:openDir")
  },
  io: {
    exportEnvs: (ids) => call("env:export", ids),
    importEnvs: () => call("env:import"),
    exportCookies: (ids) => call("env:exportCookies", ids),
    importCookies: (ids) => call("env:importCookies", ids),
    openDataDir: (id) => call("env:openDataDir", id),
    clearCache: (id) => call("env:clearCache", id)
  },
  sync: {
    start: (leaderId, followerIds) => call("sync:start", leaderId, followerIds),
    stop: () => call("sync:stop"),
    state: () => call("sync:state"),
    running: () => call("sync:running")
  },
  stats: {
    get: () => call("stats:get")
  },
  events: {
    on(cb) {
      const listener = (_e, payload) => cb(payload);
      import_electron.ipcRenderer.on("md:event", listener);
      return () => import_electron.ipcRenderer.removeListener("md:event", listener);
    }
  }
};
import_electron.contextBridge.exposeInMainWorld("matrix", api);
import_electron.contextBridge.exposeInMainWorld("electron", { ipcRenderer: import_electron.ipcRenderer });
