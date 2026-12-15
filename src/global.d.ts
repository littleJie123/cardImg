interface CardImageApi {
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
  getWorkflow: (id: string) => Promise<WorkflowClient | null>;
  listWorkflows: (keyword?: string) => Promise<{ id: string; name: string }[]>;
  deleteWorkflow: (id: string) => Promise<{ success: boolean }>;
  getActionCatalog: () => Promise<ActionCatalogItem[]>;
  addWorkflowAction: (payload: { id: string; imageActionKey: string; index?: number }) => Promise<WorkflowClient>;
  moveWorkflowAction: (payload: { id: string; fromIndex: number; toIndex: number }) => Promise<WorkflowClient>;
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
  onWorkflowEvent: (listener: (event: WorkflowRunEvent) => void) => void;
}

interface WorkflowRunEvent {
  type: 'log' | 'status' | 'error';
  message: string;
  actionId?: string;
  runState?: 'running' | 'ran' | 'error' | 'unrun';
}

interface WorkflowClient {
  id: string;
  name: string;
  actions: WorkflowClientAction[];
}

interface WorkflowClientAction {
  id: string;
  imageActionKey: string;
  name: string;
  param: any;
  metas: ActionMetaClient[];
}

interface ActionMetaClient {
  label: string;
  name: string;
  defValue?: any;
  controlType?: 'input' | 'file' | 'folder' | 'checkbox';
  notNull?: boolean;
}

interface ActionCatalogItem {
  key: string;
  name: string;
}

interface Window {
  api: CardImageApi;
}
