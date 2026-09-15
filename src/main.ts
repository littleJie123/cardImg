import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import * as path from 'path';
import * as fs from 'fs';

// Enable hot-reloading for development
try {
  require('electron-reloader')(module, {
    watchRenderer: true
  });
} catch (_) {}

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1100,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'Card Image Processor222 / 卡片图片处理工具11',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    backgroundColor: '#121214',
    show: false
  });

  // Load index.html from src using a safe relative path
  mainWindow.loadFile(path.join(__dirname, '../src/index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// IPC Handler: Safe Image Saving
ipcMain.handle('save-image', async (event, { base64Data, filename }) => {
  const { filePath } = await dialog.showSaveDialog({
    title: '保存图片1',
    defaultPath: filename,
    filters: [
      { name: 'PNG Image', extensions: ['png'] },
      { name: 'JPEG Image', extensions: ['jpg', 'jpeg'] },
      { name: 'WebP Image', extensions: ['webp'] }
    ]
  });

  if (filePath) {
    const base64Image = base64Data.replace(/^data:image\/\w+;base64,/, '');
    const dataBuffer = Buffer.from(base64Image, 'base64');
    try {
      await fs.promises.writeFile(filePath, dataBuffer);
      return { success: true, filePath };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
  return { success: false, cancelled: true };
});

// IPC Handler: Safe Image Opening
ipcMain.handle('open-file-dialog', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    title: '选择卡片图片11',
    filters: [
      { name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp'] }
    ],
    properties: ['openFile']
  });

  if (!canceled && filePaths.length > 0) {
    const filePath = filePaths[0];
    try {
      const data = await fs.promises.readFile(filePath);
      const ext = path.extname(filePath).toLowerCase().replace('.', '');
      let mimeType = `image/${ext}`;
      if (ext === 'jpg' || ext === 'jpeg') mimeType = 'image/jpeg';
      const base64 = `data:${mimeType};base64,${data.toString('base64')}`;
      return { 
        success: true, 
        filePath, 
        base64, 
        fileName: path.basename(filePath) 
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
  return { success: false, cancelled: true };
});
