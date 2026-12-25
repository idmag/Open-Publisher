/* Open Publisher — preload bridge (renderer has no Node access) */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('openPubAPI', {
  isElectron: true,
  printToPDF: (opts) => ipcRenderer.invoke('pdf:export', opts || {}),
  saveText: (text, name) => ipcRenderer.invoke('file:saveText', { text, name }),
  openText: () => ipcRenderer.invoke('file:openText'),
  onAction: (cb) => {
    ipcRenderer.on('menu-action', (_event, action) => cb(action));
  },
});
