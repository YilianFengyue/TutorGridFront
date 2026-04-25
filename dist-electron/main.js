"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const node_path_1 = __importDefault(require("node:path"));
const node_fs_1 = __importDefault(require("node:fs"));
const node_crypto_1 = require("node:crypto");
const devServerUrl = process.env.VITE_DEV_SERVER_URL;
const isDevelopment = Boolean(devServerUrl);
const DEFAULT_WORKSPACE_ROOT = "D:\\SoftInnovationCompetition\\TestFolder";
let workspaceRoot = DEFAULT_WORKSPACE_ROOT;
let mainWindow = null;
function createMainWindow() {
    mainWindow = new electron_1.BrowserWindow({
        width: 1280,
        height: 800,
        minWidth: 1024,
        minHeight: 700,
        show: false,
        webPreferences: {
            preload: node_path_1.default.join(__dirname, "preload.js"),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false,
        },
    });
    mainWindow.once("ready-to-show", () => {
        mainWindow?.show();
    });
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        electron_1.shell.openExternal(url);
        return { action: "deny" };
    });
    if (isDevelopment && devServerUrl) {
        mainWindow.loadURL(new URL("index.html", devServerUrl).toString());
    }
    else {
        mainWindow.loadFile(node_path_1.default.join(__dirname, "../dist/index.html"));
    }
}
function workspacePaths() {
    return {
        root: workspaceRoot,
        hyperdocs: node_path_1.default.join(workspaceRoot, "hyperdocs"),
        tilesJson: node_path_1.default.join(workspaceRoot, "tiles.json"),
    };
}
async function ensureDirs() {
    const p = workspacePaths();
    await node_fs_1.default.promises.mkdir(p.root, { recursive: true });
    await node_fs_1.default.promises.mkdir(p.hyperdocs, { recursive: true });
}
function resolveSafe(relPath) {
    const full = node_path_1.default.resolve(workspaceRoot, relPath);
    if (!full.startsWith(node_path_1.default.resolve(workspaceRoot))) {
        throw new Error("Path escapes workspace root");
    }
    return full;
}
function sanitizeName(name) {
    return name.replace(/[\\/:*?"<>|]/g, "_").replace(/^\.+/, "") || "untitled";
}
async function uniqueRootName(originalName) {
    const safe = sanitizeName(originalName);
    const dot = safe.lastIndexOf(".");
    const stem = dot > 0 ? safe.slice(0, dot) : safe;
    const ext = dot > 0 ? safe.slice(dot) : "";
    let candidate = safe;
    let i = 1;
    while (true) {
        try {
            await node_fs_1.default.promises.access(node_path_1.default.join(workspaceRoot, candidate));
        }
        catch {
            return candidate;
        }
        candidate = `${stem} (${i})${ext}`;
        i++;
    }
}
const ROOT_RESERVED = new Set(["tiles.json"]);
const ROOT_RESERVED_DIRS = new Set(["hyperdocs"]);
function registerIpcHandlers() {
    electron_1.ipcMain.handle("app:getInfo", () => ({
        name: electron_1.app.getName(),
        version: electron_1.app.getVersion(),
        userDataPath: electron_1.app.getPath("userData"),
        isDevelopment,
    }));
    electron_1.ipcMain.handle("workspace:pickFolder", async () => {
        const result = await electron_1.dialog.showOpenDialog({
            title: "选择工作区文件夹",
            properties: ["openDirectory"],
        });
        if (result.canceled)
            return null;
        return result.filePaths[0];
    });
    electron_1.ipcMain.handle("workspace:getRoot", async () => {
        await ensureDirs();
        return workspaceRoot;
    });
    electron_1.ipcMain.handle("workspace:setRoot", async (_, newRoot) => {
        workspaceRoot = newRoot;
        await ensureDirs();
        return workspaceRoot;
    });
    electron_1.ipcMain.handle("workspace:loadTiles", async () => {
        await ensureDirs();
        const p = workspacePaths();
        try {
            const text = await node_fs_1.default.promises.readFile(p.tilesJson, "utf-8");
            return JSON.parse(text);
        }
        catch (e) {
            if (e.code === "ENOENT")
                return null;
            throw e;
        }
    });
    electron_1.ipcMain.handle("workspace:saveTiles", async (_, data) => {
        await ensureDirs();
        const p = workspacePaths();
        await node_fs_1.default.promises.writeFile(p.tilesJson, JSON.stringify(data, null, 2), "utf-8");
    });
    electron_1.ipcMain.handle("workspace:importFile", async (_, payload) => {
        await ensureDirs();
        const filename = await uniqueRootName(payload.originalName);
        const fullPath = node_path_1.default.join(workspaceRoot, filename);
        await node_fs_1.default.promises.writeFile(fullPath, Buffer.from(payload.buffer));
        return { relPath: filename };
    });
    electron_1.ipcMain.handle("workspace:listRootFiles", async () => {
        await ensureDirs();
        const entries = await node_fs_1.default.promises.readdir(workspaceRoot, {
            withFileTypes: true,
        });
        const result = [];
        for (const entry of entries) {
            if (!entry.isFile())
                continue;
            if (ROOT_RESERVED.has(entry.name))
                continue;
            if (ROOT_RESERVED_DIRS.has(entry.name))
                continue;
            const stat = await node_fs_1.default.promises.stat(node_path_1.default.join(workspaceRoot, entry.name));
            result.push({
                name: entry.name,
                size: stat.size,
                mtime: stat.mtimeMs,
            });
        }
        return result;
    });
    electron_1.ipcMain.handle("workspace:fileExists", async (_, relPath) => {
        try {
            const fullPath = resolveSafe(relPath);
            await node_fs_1.default.promises.access(fullPath);
            return true;
        }
        catch {
            return false;
        }
    });
    electron_1.ipcMain.handle("workspace:readFileBuffer", async (_, relPath) => {
        const fullPath = resolveSafe(relPath);
        const data = await node_fs_1.default.promises.readFile(fullPath);
        return new Uint8Array(data);
    });
    electron_1.ipcMain.handle("workspace:readText", async (_, relPath) => {
        const fullPath = resolveSafe(relPath);
        return node_fs_1.default.promises.readFile(fullPath, "utf-8");
    });
    electron_1.ipcMain.handle("workspace:writeText", async (_, payload) => {
        const fullPath = resolveSafe(payload.relPath);
        await node_fs_1.default.promises.mkdir(node_path_1.default.dirname(fullPath), { recursive: true });
        await node_fs_1.default.promises.writeFile(fullPath, payload.content, "utf-8");
    });
    electron_1.ipcMain.handle("workspace:createHyperdoc", async (_, initialContent = "") => {
        await ensureDirs();
        const p = workspacePaths();
        const id = (0, node_crypto_1.randomUUID)();
        const filename = `${id}.md`;
        const fullPath = node_path_1.default.join(p.hyperdocs, filename);
        await node_fs_1.default.promises.writeFile(fullPath, initialContent, "utf-8");
        return { relPath: `hyperdocs/${filename}` };
    });
    electron_1.ipcMain.handle("workspace:deleteFile", async (_, relPath) => {
        const fullPath = resolveSafe(relPath);
        try {
            await node_fs_1.default.promises.unlink(fullPath);
        }
        catch (e) {
            if (e.code !== "ENOENT")
                throw e;
        }
    });
    electron_1.ipcMain.handle("workspace:openExternal", async (_, relPath) => {
        const fullPath = resolveSafe(relPath);
        await electron_1.shell.openPath(fullPath);
    });
}
const gotLock = electron_1.app.requestSingleInstanceLock();
if (!gotLock) {
    electron_1.app.quit();
}
else {
    electron_1.app.on("second-instance", () => {
        if (!mainWindow)
            return;
        if (mainWindow.isMinimized())
            mainWindow.restore();
        mainWindow.focus();
    });
    electron_1.app.whenReady().then(() => {
        registerIpcHandlers();
        createMainWindow();
        electron_1.app.on("activate", () => {
            if (electron_1.BrowserWindow.getAllWindows().length === 0) {
                createMainWindow();
            }
        });
    });
}
electron_1.app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
        electron_1.app.quit();
    }
});
//# sourceMappingURL=main.js.map