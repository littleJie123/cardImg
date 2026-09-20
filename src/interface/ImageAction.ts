import ImageActionMeta from "./ImageActionMeta";
export interface ImageBuffer{
  /*图片的数据*/
  buffer:Buffer;
  
  /**文件名 */
  fileName?:string

  /** 路径 */
  filePath?:string;
}

export type ActionEvent = {
  type: 'log' | 'status' | 'error';
  message: string;
  actionId?: string;
  runState?: 'running' | 'ran' | 'error' | 'unrun';
};

/**
 * 处理图片的动作
 */
export abstract class ImageAction{
 

  protected param?:any;
  protected nextAction?:ImageAction;
  protected imageBuffer:ImageBuffer;
  protected onEvent?: (event: ActionEvent) => void;

  setParam(param:any){
    this.param = param;
  }

  setNextAction(nextAction:ImageAction){
    this.nextAction = nextAction
  }

  setOnEvent(onEvent: (event: ActionEvent) => void) {
    this.onEvent = onEvent;
  }

  protected emit(event: ActionEvent) {
    if (this.onEvent) {
      this.onEvent(event);
    }
  }

  protected abstract beforeProcess():Promise<void>;
  
  protected abstract printStartLog(): string;
  protected abstract printEndLog(): string;

  async start(buffer:ImageBuffer){
    this.imageBuffer = buffer;
    if(this.beforeProcess){
      await this.beforeProcess()
    }
    
    this.emit({ type: 'status', message: `${this.getName()}: 运行中` });
    this.emit({ type: 'log', message: this.printStartLog() });

    buffer = await this.process();
    while(buffer != null){
      if(this.nextAction){
        await this.nextAction.start(buffer);
      }
      buffer = await this.process()
    }
    this.emit({ type: 'log', message: this.printEndLog() });
    this.emit({ type: 'status', message: `${this.getName()}: 已运行` });
  }

  protected abstract process():Promise<ImageBuffer>;
  /**
   * key
   */
  abstract getKey():string

  /**
   * 名称
   */
  abstract getName():string;

  /**
   * 运行前检查参数。返回错误信息列表，空数组表示通过。
   */
  check(): string[] {
    const errors: string[] = [];
    const metas = this.getMetas ? this.getMetas() : [];
    for (const meta of metas || []) {
      const value = this.param?.[meta.name] ?? meta.defValue;
      if (meta.notNull && (value == null || String(value).trim() === '')) {
        errors.push(`${this.getName()}: ${meta.label}不能为空`);
      }
    }
    return errors;
  }

  /**
   * 参数元数据，从界面中取得后传给
   */
  abstract getMetas?():ImageActionMeta[];
}