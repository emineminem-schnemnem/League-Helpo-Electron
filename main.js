const { app, BrowserWindow, ipcMain, session } = require("electron");const path = require("path");
const Store = require("electron-store");

const store = new Store();

let mainWindow;
let settingsWindow;

const loadMainWindow = () => {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 900,
        minHeight: 600,
        frame: false,
        backgroundColor: "#0a0e1a",
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            webviewTag: true,
            preload: path.join(__dirname, "preload.js"),
        },
    });

 // Intercept new-window events from any webview and forward to renderer
    mainWindow.webContents.on("did-attach-webview", (_event, webviewContents) => {
        webviewContents.setWindowOpenHandler(({ url }) => {
            // Tell the renderer: this webview wants to open a new tab with this url
            mainWindow.webContents.send("new-tab", webviewContents.id, url);
            return { action: "deny" };
        });
    });


    mainWindow.loadFile(path.join(__dirname, "index.html"));
};

// --- Adblock ---
// Hooks into the same named session the webviews use (partition="persist:main").
// Installed before loadMainWindow so it's active before any request is made.
const AD_HOSTS = [
    // Ad networks & exchanges
    "*://*.doubleclick.net/*",
    "*://*.googlesyndication.com/*",
    "*://*.googleadservices.com/*",
    "*://*.google-analytics.com/*",
    "*://*.googletagmanager.com/*",
    "*://*.googletagservices.com/*",
    "*://*.adnxs.com/*",
    "*://*.adroll.com/*",
    "*://*.advertising.com/*",
    "*://*.amazon-adsystem.com/*",
    "*://*.adsafeprotected.com/*",
    "*://*.adsrvr.org/*",
    "*://*.criteo.com/*",
    "*://*.criteo.net/*",
    "*://*.casalemedia.com/*",
    "*://*.openx.net/*",
    "*://*.rubiconproject.com/*",
    "*://*.pubmatic.com/*",
    "*://*.smartadserver.com/*",
    "*://*.taboola.com/*",
    "*://*.outbrain.com/*",
    "*://*.sharethrough.com/*",
    "*://*.appnexus.com/*",
    "*://*.bidswitch.net/*",
    "*://*.sovrn.com/*",
    "*://*.media.net/*",
    "*://*.moatads.com/*",
    //custom ads
    "*://*.bidtheater.com/*",
    "*://*.adition.com/*",
    "*://*.sitescout.com/*",
    "*://*.360yield.com/*",
    "*://*.everesttech.net/*",
    // Trackers & analytics
    "*://*.scorecardresearch.com/*",
    "*://*.quantserve.com/*",
    "*://*.hotjar.com/*",
    "*://*.segment.com/*",
    "*://*.segment.io/*",
    "*://*.mixpanel.com/*",
    "*://*.amplitude.com/*",
    "*://*.fullstory.com/*",
    "*://*.clarity.ms/*",
    "*://*.facebook.com/tr/*",
    "*://*.facebook.net/en_US/fbevents.js",
    // Generic subdomains did not work.
];

function installAdblock(ses) {
    ses.webRequest.onBeforeRequest({ urls: AD_HOSTS }, (_details, callback) => {
        callback({ cancel: true });
    });
}

app.on("ready", () => {
    installAdblock(session.fromPartition("persist:main"));
    loadMainWindow();
});

app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) loadMainWindow();
});

// --- Settings Window ---
ipcMain.handle("open-settings", () => {
    if (settingsWindow) {
        settingsWindow.focus();
        return;
    }
    settingsWindow = new BrowserWindow({
        width: 520,
        height: 620,
        parent: mainWindow,
        modal: false,
        frame: false,
        backgroundColor: "#0a0e1a",
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, "preload.js"),
        },
    });
    settingsWindow.loadFile(path.join(__dirname, "settings.html"));
    settingsWindow.on("closed", () => {
        settingsWindow = null;
    });
});

ipcMain.handle("close-settings", () => {
    if (settingsWindow) settingsWindow.close();
});

// --- Store: get/set ---
ipcMain.handle("store-get", (event, key) => store.get(key));
ipcMain.handle("store-set", (event, key, value) => store.set(key, value));

// --- Notify main window to reload tabs after settings saved ---
ipcMain.handle("settings-saved", () => {
    if (mainWindow) mainWindow.webContents.send("reload-tabs");
    if (settingsWindow) settingsWindow.close();
});

// --- Window controls ---
ipcMain.handle("window-minimize", () => mainWindow.minimize());
ipcMain.handle("window-maximize", () => {
    mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
});
ipcMain.handle("window-close", () => mainWindow.close());