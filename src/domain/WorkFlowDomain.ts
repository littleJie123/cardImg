import * as fs from 'fs';
import * as path from 'path';
import WorkFlow from '../interface/WorkFlow';
import UuidUtil from '../util/UuidUtil';
import { ImageAction, ActionEvent } from '../interface/ImageAction';
import ImageActionFac from '../interface/imageAction/ImageActionFac';

const DATA_PATH = path.join(process.cwd(), 'json', 'workflow.json');

export default class WorkFlowDomain {
  private static workFlowMap: Map<string, WorkFlow> = new Map();

  private static loadFromFile(): { datas: WorkFlow[] } {
    if (!fs.existsSync(DATA_PATH)) {
      return { datas: [] };
    }
    const data = fs.readFileSync(DATA_PATH, 'utf-8');
    return JSON.parse(data);
  }

  private static persistToFile(data: { datas: WorkFlow[] }) {
    if (!fs.existsSync(path.dirname(DATA_PATH))) {
      fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
    }
    fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2));
  }

  static init() {
    const data = this.loadFromFile();
    data.datas.forEach(wf => this.workFlowMap.set(wf.id, wf));
  }

  static create(type: 'file' | 'directory'): WorkFlow {
    const workflow: WorkFlow = {
      id: UuidUtil.generate(),
      name: '新工作流',
      actions: [{
        id: UuidUtil.generate(),
        imageActionKey: type === 'directory' ? 'ReadImageDirectory' : 'ReadImageFile',
        param: {}
      }]
    };
    this.saveToCache(workflow);
    return workflow;
  }

  static toClient(workflow: WorkFlow) {
    return {
      id: workflow.id,
      name: workflow.name,
      actions: (workflow.actions || []).map(action => {
        const instance = ImageActionFac.getImageByKey(action.imageActionKey);
        return {
          id: action.id,
          imageActionKey: action.imageActionKey,
          name: instance ? instance.getName() : action.imageActionKey,
          param: action.param || {},
          metas: instance && instance.getMetas ? instance.getMetas() : []
        };
      })
    };
  }

  static addAction(id: string, imageActionKey: string, index?: number) {
    const workflow = this.getById(id);
    if (!workflow) {
      throw new Error(`Workflow not found: ${id}`);
    }
    if (!ImageActionFac.getImageByKey(imageActionKey)) {
      throw new Error(`Action not found: ${imageActionKey}`);
    }

    const action = {
      id: UuidUtil.generate(),
      imageActionKey,
      param: {}
    };
    const at = index == null ? workflow.actions.length : Math.max(0, Math.min(index, workflow.actions.length));
    workflow.actions.splice(at, 0, action);
    this.saveToCache(workflow);
    return workflow;
  }

  static moveAction(id: string, fromIndex: number, toIndex: number) {
    const workflow = this.getById(id);
    if (!workflow) {
      throw new Error(`Workflow not found: ${id}`);
    }

    const { actions } = workflow;
    if (fromIndex < 0 || fromIndex >= actions.length) {
      throw new Error(`Invalid fromIndex: ${fromIndex}`);
    }

    const to = Math.max(0, Math.min(toIndex, actions.length));
    if (fromIndex === to || fromIndex + 1 === to) {
      return workflow;
    }

    const [item] = actions.splice(fromIndex, 1);
    const insertAt = fromIndex < to ? to - 1 : to;
    actions.splice(insertAt, 0, item);
    this.saveToCache(workflow);
    return workflow;
  }

  static removeAction(id: string, actionId: string) {
    const workflow = this.getById(id);
    if (!workflow) {
      throw new Error(`Workflow not found: ${id}`);
    }
    workflow.actions = workflow.actions.filter(action => action.id !== actionId);
    this.saveToCache(workflow);
    return workflow;
  }

  

  static getById(id: string): WorkFlow | undefined {
    let ret = this.workFlowMap.get(id);
    if(ret == null){
      let json = this.loadFromFile();
      ret = json.datas.find(row=>row.id==id);
      if (ret) {
        this.workFlowMap.set(ret.id, ret);
      }
    }
    return ret;
  }

  static list(keyword?: string): WorkFlow[] {
    const data = this.loadFromFile();
    const workflows = data && Array.isArray(data.datas) ? data.datas : [];
    const query = (keyword || '').trim();
    if (!query) {
      return workflows;
    }
    return workflows.filter(wf => (wf.name || '').includes(query));
  }

  static delete(id: string) {
    const data = this.loadFromFile();
    data.datas = data.datas.filter(wf => wf.id !== id);
    
    this.workFlowMap.delete(id);
    this.persistToFile(data);
  }

  /**
   * 只从内存缓存移除，不改 json 文件。下次 getById 会重新从文件读取。
   */
  static evictFromCache(id: string) {
    this.workFlowMap.delete(id);
  }

  /**
   * 仅仅更新到缓存
   * @param workflow 
   */
  static saveToCache(workflow: WorkFlow) {
    if(workflow.id == null){
      workflow.id = UuidUtil.generate()
    }
    this.workFlowMap.set(workflow.id,workflow);

  }

  

  /**
   * 持久化
   * @param workflow 
   */
  static save(workflow: WorkFlow) {
    this.saveToCache(workflow);
    const data = this.loadFromFile();
    const index = data.datas.findIndex(wf => wf.id === workflow.id);

    if (index !== -1) {
      data.datas[index] = workflow;
    } else {
      data.datas.push(workflow);
    }

    this.workFlowMap.set(workflow.id, workflow);
    this.persistToFile(data);
  }

  static async start(id: string, onEvent?: (event: ActionEvent) => void) {
    const workflow = this.getById(id);
    if (!workflow || workflow.actions.length === 0) {
      throw new Error(`Workflow not found or empty: ${id}`);
    }

    const actionInstances: ImageAction[] = [];
    for (const action of workflow.actions) {
      const instance = ImageActionFac.getImageByKey(action.imageActionKey);
      if (!instance) {
        throw new Error(`Action not found: ${action.imageActionKey}`);
      }
      instance.setParam(action.param);
      instance.setOnEvent((event) => {
        if (!onEvent) return;
        let runState: ActionEvent['runState'];
        if (event.type === 'status') {
          if (event.message.includes('运行中')) runState = 'running';
          else if (event.message.includes('已运行')) runState = 'ran';
        }
        onEvent({
          ...event,
          actionId: action.id,
          runState
        });
      });
      actionInstances.push(instance);
    }

    const checkErrors: string[] = [];
    for (let i = 0; i < actionInstances.length; i++) {
      const action = workflow.actions[i];
      const errors = actionInstances[i].check();
      if (errors.length > 0) {
        for (const message of errors) {
          onEvent?.({
            type: 'error',
            message,
            actionId: action.id,
            runState: 'error'
          });
        }
        checkErrors.push(...errors);
      } else {
        onEvent?.({
          type: 'status',
          message: `${actionInstances[i].getName()}: 检查通过`,
          actionId: action.id,
          runState: 'unrun'
        });
      }
    }
    if (checkErrors.length > 0) {
      throw new Error('参数检查未通过');
    }

    // Link actions
    for (let i = 0; i < actionInstances.length - 1; i++) {
      actionInstances[i].setNextAction(actionInstances[i + 1]);
    }

    // Start execution
    await actionInstances[0].start({ buffer: Buffer.alloc(0) });
  }
}
