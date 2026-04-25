"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const api = {
    app: {
        getInfo: () => electron_1.ipcRenderer.invoke("app:getInfo"),
    },
    workspace: {
        pickFolder: () => electron_1.ipcRenderer.invoke("workspace:pickFolder"),
        getRoot: () => electron_1.ipcRenderer.invoke("workspace:getRoot"),
        setRoot: (newRoot) => electron_1.ipcRenderer.invoke("workspace:setRoot", newRoot),
        loadTiles: () => electron_1.ipcRenderer.invoke("workspace:loadTiles"),
        saveTiles: (data) => electron_1.ipcRenderer.invoke("workspace:saveTiles", data),
        importFile: (payload) => electron_1.ipcRenderer.invoke("workspace:importFile", payload),
        listRootFiles: () => electron_1.ipcRenderer.invoke("workspace:listRootFiles"),
        fileExists: (relPath) => electron_1.ipcRenderer.invoke("workspace:fileExists", relPath),
        readFileBuffer: (relPath) => electron_1.ipcRenderer.invoke("workspace:readFileBuffer", relPath),
        readText: (relPath) => electron_1.ipcRenderer.invoke("workspace:readText", relPath),
        writeText: (payload) => electron_1.ipcRenderer.invoke("workspace:writeText", payload),
        createHyperdoc: (initialContent) => electron_1.ipcRenderer.invoke("workspace:createHyperdoc", initialContent ?? ""),
        deleteFile: (relPath) => electron_1.ipcRenderer.invoke("workspace:deleteFile", relPath),
        openExternal: (relPath) => electron_1.ipcRenderer.invoke("workspace:openExternal", relPath),
    },
};
electron_1.contextBridge.exposeInMainWorld("metaAgent", api);
//# sourceMappingURL=preload.js.map