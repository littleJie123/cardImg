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
  createWorkflow: (type: 'file' | 'directory') => Promise<{ id: string }>;
  getWorkflow: (id: string) => Promise<{
    id: string;
    name: string;
    actions: {
      id: string;
      imageActionKey: string;
      name: string;
      param: any;
      metas: any[];
    }[];
  } | null>;
  listWorkflows: (keyword?: string) => Promise<{ id: string; name: string }[]>;
  deleteWorkflow: (id: string) => Promise<{ success: boolean }>;
  getActionCatalog: () => Promise<{ key: string; name: string }[]>;
  addWorkflowAction: (payload: { id: string; imageActionKey: string; index?: number }) => Promise<{
    id: string;
    name: string;
    actions: {
      id: string;
      imageActionKey: string;
      name: string;
      param: any;
      metas: any[];
    }[];
  }>;
  moveWorkflowAction: (payload: { id: string; fromIndex: number; toIndex: number }) => Promise<{
    id: string;
    name: string;
    actions: {
      id: string;
      imageActionKey: string;
      name: string;
      param: any;
      metas: any[];
    }[];
  }>;
  saveWorkflowCache: (workflow: {
    id: string;
    name: string;
    actions: { id: string; imageActionKey: string; param?: any }[];
  }) => Promise<{ success: boolean }>;
  discardWorkflowCache: (id: string) => Promise<{ success: boolean }>;
  saveWorkflow: (workflow: {
    id: string;
    name: string;
    actions: { id: string; imageActionKey: string; param?: any }[];
  }) => Promise<{ success: boolean }>;
  selectPath: (payload: { kind: 'file' | 'folder'; defaultPath?: string }) => Promise<{
    success: boolean;
    path?: string;
    paths?: string[];
    cancelled?: boolean;
  }>;
  startWorkflow: (id: string) => Promise<{ success: boolean; error?: string }>;
  onWorkflowEvent: (listener: (event: {
    type: 'log' | 'status' | 'error';
    message: string;
    actionId?: string;
    runState?: 'running' | 'ran' | 'error' | 'unrun';
  }) => void) => void;
}

const api: CardImageApi = {
  openFile: () => ipcRenderer.invoke('open-file-dialog'),
  saveImage: (data) => ipcRenderer.invoke('save-image', data),
  createWorkflow: (type) => ipcRenderer.invoke('create-workflow', type),
  getWorkflow: (id) => ipcRenderer.invoke('get-workflow', id),
  listWorkflows: (keyword) => ipcRenderer.invoke('list-workflows', keyword),
  deleteWorkflow: (id) => ipcRenderer.invoke('delete-workflow', id),
  getActionCatalog: () => ipcRenderer.invoke('get-action-catalog'),
  addWorkflowAction: (payload) => ipcRenderer.invoke('add-workflow-action', payload),
  moveWorkflowAction: (payload) => ipcRenderer.invoke('move-workflow-action', payload),
  saveWorkflowCache: (workflow) => ipcRenderer.invoke('save-workflow-cache', workflow),
  discardWorkflowCache: (id) => ipcRenderer.invoke('discard-workflow-cache', id),
  saveWorkflow: (workflow) => ipcRenderer.invoke('save-workflow', workflow),
  selectPath: (payload) => ipcRenderer.invoke('select-path', payload),
  startWorkflow: (id) => ipcRenderer.invoke('start-workflow', id),
  onWorkflowEvent: (listener) => {
    ipcRenderer.on('workflow-event', (_event, data) => listener(data));
  },
};

contextBridge.exposeInMainWorld('api', api);
