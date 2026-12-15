import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import WorkFlowDomain from './domain/WorkFlowDomain';
import WorkFlow from './interface/WorkFlow';
import ImageActionFac from './interface/imageAction/ImageActionFac';
import { dialogOptionsFor, PathPickerKind, IMAGE_EXTENSIONS } from './util/PathPicker';

function srcFile(...segments: string[]) {
  return path.join(__dirname, '..', 'src', ...segments);
}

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

  mainWindow.loadFile(srcFile('index.html'));
  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    console.error('Page failed to load', { errorCode, errorDescription, validatedURL });
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });
}

app.whenReady().then(() => {
  WorkFlowDomain.init();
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
      { name: 'Images', extensions: IMAGE_EXTENSIONS }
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

ipcMain.handle('select-path', async (event, payload: { kind: PathPickerKind; defaultPath?: string }) => {
  const win = BrowserWindow.fromWebContents(event.sender) || undefined;
  const options = dialogOptionsFor(payload.kind, payload.defaultPath);
  const { canceled, filePaths } = await dialog.showOpenDialog(win, options);

  if (!canceled && filePaths.length > 0) {
    return { success: true, path: filePaths[0], paths: filePaths };
  }
  return { success: false, cancelled: true };
});

ipcMain.handle('create-workflow', async (_event, type: 'file' | 'directory') => {
  const workflow = WorkFlowDomain.create(type);
  return { id: workflow.id };
});

ipcMain.handle('list-workflows', async (_event, keyword?: string) => {
  return WorkFlowDomain.list(keyword).map(workflow => ({
    id: workflow.id,
    name: workflow.name
  }));
});

ipcMain.handle('delete-workflow', async (_event, id: string) => {
  WorkFlowDomain.delete(id);
  return { success: true };
});

ipcMain.handle('get-workflow', async (_event, id: string) => {
  const workflow = WorkFlowDomain.getById(id);
  return workflow ? WorkFlowDomain.toClient(workflow) : null;
});

ipcMain.handle('get-action-catalog', async () => {
  return ImageActionFac.getAll().map(action => ({
    key: action.getKey(),
    name: action.getName()
  }));
});

ipcMain.handle('add-workflow-action', async (_event, payload: { id: string; imageActionKey: string; index?: number }) => {
  const workflow = WorkFlowDomain.addAction(payload.id, payload.imageActionKey, payload.index);
  return WorkFlowDomain.toClient(workflow);
});

ipcMain.handle('move-workflow-action', async (_event, payload: { id: string; fromIndex: number; toIndex: number }) => {
  const workflow = WorkFlowDomain.moveAction(payload.id, payload.fromIndex, payload.toIndex);
  return WorkFlowDomain.toClient(workflow);
});

ipcMain.handle('save-workflow-cache', async (_event, workflow: WorkFlow) => {
  WorkFlowDomain.saveToCache(workflow);
  return { success: true };
});

ipcMain.handle('discard-workflow-cache', async (_event, id: string) => {
  WorkFlowDomain.evictFromCache(id);
  return { success: true };
});

ipcMain.handle('save-workflow', async (_event, workflow: WorkFlow) => {
  WorkFlowDomain.save(workflow);
  return { success: true };
});

ipcMain.handle('start-workflow', async (event, id: string) => {
  try {
    await WorkFlowDomain.start(id, (actionEvent) => {
      event.sender.send('workflow-event', actionEvent);
    });
    return { success: true };
  } catch (error: any) {
    if (error?.message !== '参数检查未通过') {
      event.sender.send('workflow-event', {
        type: 'error',
        message: `运行失败: ${error.message}`
      });
    }
    return { success: false, error: error.message };
  }
});

