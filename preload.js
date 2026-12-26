const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
    // Window controls
    minimize:      () => ipcRenderer.invoke("window-minimize"),
    maximize:      () => ipcRenderer.invoke("window-maximize"),
    close:         () => ipcRenderer.invoke("window-close"),

    // Settings window
    openSettings:  () => ipcRenderer.invoke("open-settings"),
    closeSettings: () => ipcRenderer.invoke("close-settings"),
    settingsSaved: () => ipcRenderer.invoke("settings-saved"),

    // Persistent store
    storeGet: (key)        => ipcRenderer.invoke("store-get", key),
    storeSet: (key, value) => ipcRenderer.invoke("store-set", key, value),

    // Platform
    platform: process.platform,

    // Main window listener (reload after settings save)
    onReloadTabs: (callback) => ipcRenderer.on("reload-tabs", callback),

     // New-tab requests originating from webview window.open / right-click
    onNewTab: (callback) => ipcRenderer.on("new-tab", (_event, webviewId, url) => callback(webviewId, url)),
});