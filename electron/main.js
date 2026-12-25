/* Open Publisher — Electron main process (Windows desktop app) */
const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow = null;

function sendAction(action) {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('menu-action', action);
}

function buildMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        { label: 'New', accelerator: 'CmdOrCtrl+N', click: () => sendAction('new') },
        { label: 'Open…', accelerator: 'CmdOrCtrl+O', click: () => sendAction('open') },
        { type: 'separator' },
        { label: 'Save', accelerator: 'CmdOrCtrl+S', click: () => sendAction('save') },
        { label: 'Save As…', accelerator: 'CmdOrCtrl+Shift+S', click: () => sendAction('save-as') },
        { type: 'separator' },
        { label: 'Export PDF…', accelerator: 'CmdOrCtrl+E', click: () => sendAction('export-pdf') },
        { label: 'Print…', accelerator: 'CmdOrCtrl+P', click: () => sendAction('print') },
        { type: 'separator' },
        { label: 'Exit', accelerator: 'Alt+F4', role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { label: 'Undo', accelerator: 'CmdOrCtrl+Z', click: () => sendAction('undo') },
        { label: 'Redo', accelerator: 'CmdOrCtrl+Y', click: () => sendAction('redo') },
        { type: 'separator' },
        { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { label: 'Zoom In', accelerator: 'CmdOrCtrl+=', click: () => sendAction('zoom-in') },
        { label: 'Zoom Out', accelerator: 'CmdOrCtrl+-', click: () => sendAction('zoom-out') },
        { label: 'Fit Page', accelerator: 'CmdOrCtrl+0', click: () => sendAction('zoom-fit') },
        { type: 'separator' },
        { label: 'Toggle Full Screen', accelerator: 'F11', role: 'togglefullscreen' },
        { label: 'Reload', accelerator: 'F5', role: 'reload' },
      ],
    },
    {
      label: 'Tools',
      submenu: [
        { label: 'Design Checker', click: () => sendAction('design-checker') },
        { label: 'Help & Shortcuts', accelerator: 'F1', click: () => sendAction('help') },
      ],
    },
    {
      label: 'Help',
      submenu: [
        { label: 'Help & Shortcuts', click: () => sendAction('help') },
        {
          label: 'About Open Publisher',
          click: () => dialog.showMessageBox(mainWindow, {
            type: 'info',
            title: 'About Open Publisher',
            message: 'Open Publisher ' + app.getVersion(),
            detail: 'A free desktop publishing application modelled on Microsoft Publisher: text & picture frames, shapes, WordArt, tables, charts, calendars, colour schemes, master pages, linked text, templates, mail merge, PDF/HTML/PNG export and Pack and Go.\n\nDocuments save as .opub. Feature tour maps to the chapters of "Using Microsoft Publisher 2010".',
            buttons: ['OK'],
          }),
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1520,
    height: 950,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: '#771c3f',
    title: 'Open Publisher',
    icon: path.join(__dirname, '..', 'assets', 'icon.png'),
    autoHideMenuBar: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.on('closed', () => { mainWindow = null; });

  /* Open external links in the system browser, never navigate the app away */
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://') && !url.includes('127.0.0.1') && !url.includes('localhost')) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  if (process.env.OP_URL) mainWindow.loadURL(process.env.OP_URL);
  else mainWindow.loadFile(path.join(__dirname, '..', 'index.html'));

  if (process.env.OP_DEVTOOLS === '1') mainWindow.webContents.openDevTools();
}

ipcMain.handle('pdf:export', async (event, opts = {}) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const suggested = String(opts.title || 'publication').replace(/[\\/:*?"<>|]/g, '-');
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Export PDF',
    defaultPath: suggested + '.pdf',
    filters: [{ name: 'PDF document', extensions: ['pdf'] }],
  });
  if (canceled || !filePath) return false;
  const data = await win.webContents.printToPDF({
    printBackground: true,
    preferCSSPageSize: true,
    generateTaggedPDF: false,
    margins: { marginType: 'none' },
  });
  fs.writeFileSync(filePath, data);
  return true;
});

ipcMain.handle('file:saveText', async (event, payload = {}) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Save document',
    defaultPath: payload.name || 'publication.opub',
    filters: [{ name: 'Open Publisher document', extensions: ['opub'] }, { name: 'All files', extensions: ['*'] }],
  });
  if (canceled || !filePath) return false;
  fs.writeFileSync(filePath, String(payload.text || ''), 'utf8');
  return filePath;
});

ipcMain.handle('file:openText', async (event, opts = {}) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: 'Open document',
    properties: ['openFile'],
    filters: [{ name: 'Open Publisher document', extensions: ['opub', 'json', 'oput'] }],
  });
  if (canceled || !filePaths.length) return null;
  const file = filePaths[0];
  return { name: path.basename(file), text: fs.readFileSync(file, 'utf8') };
});

app.whenReady().then(() => {
  buildMenu();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
