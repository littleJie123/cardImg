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

  static getAll(): WorkFlow[] {
    return Array.from(this.workFlowMap.values());
  }

  static getById(id: string): WorkFlow | undefined {
    return this.workFlowMap.get(id);
  }

  static delete(id: string) {
    const data = this.loadFromFile();
    data.datas = data.datas.filter(wf => wf.id !== id);
    
    this.workFlowMap.delete(id);
    this.persistToFile(data);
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
    const workflow = this.workFlowMap.get(id);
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
      if (onEvent) {
        instance.setOnEvent(onEvent);
      }
      actionInstances.push(instance);
    }

    // Link actions
    for (let i = 0; i < actionInstances.length - 1; i++) {
      actionInstances[i].setNextAction(actionInstances[i + 1]);
    }

    // Start execution
    await actionInstances[0].start({ buffer: Buffer.alloc(0) });
  }
}
