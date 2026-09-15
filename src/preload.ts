import { contextBridge, ipcRenderer } from 'electron';

export interface CardImageApi {
  openFile: () => Promise<{
    success: boolean;
    filePath?: string;
    base64?: string;
    fileName?: string;
    error?: string;
    cancelled?: boolean;
  }>;
  saveImage: (data: { base64Data: string; filename: string }) => Promise<{
    success: boolean;
    filePath?: string;
    error?: string;
    cancelled?: boolean;
  }>;
}

const api: CardImageApi = {
  openFile: () => ipcRenderer.invoke('open-file-dialog'),
  saveImage: (data) => ipcRenderer.invoke('save-image', data),
};

contextBridge.exposeInMainWorld('api', api);
