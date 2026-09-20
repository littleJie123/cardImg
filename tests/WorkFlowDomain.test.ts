import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import WorkFlowDomain from '../src/domain/WorkFlowDomain';
import WorkFlow from '../src/interface/WorkFlow';
import ReadImageFile from '../src/interface/imageAction/ReadImageFile';
import { ActionEvent } from '../src/interface/ImageAction';

describe('WorkFlowDomain', () => {
  beforeEach(() => {
    // Clear the memory map before each test
    (WorkFlowDomain as any).workFlowMap.clear();
  });

  it('should saveToCache and get a workflow', () => {
    const wf: WorkFlow = { id: '1', name: 'Test', actions: [] };
    WorkFlowDomain.saveToCache(wf);
    expect(WorkFlowDomain.getById('1')).toEqual(wf);
  });

  it('should update a workflow using saveToCache', () => {
    const wf: WorkFlow = { id: '1', name: 'Test', actions: [] };
    WorkFlowDomain.saveToCache(wf);
    const updatedWf: WorkFlow = { id: '1', name: 'Updated', actions: [] };
    WorkFlowDomain.saveToCache(updatedWf);
    expect(WorkFlowDomain.getById('1')?.name).toBe('Updated');
  });

  it('should delete a workflow', () => {
    const wf: WorkFlow = { id: '1', name: 'Test', actions: [] };
    WorkFlowDomain.saveToCache(wf);
    WorkFlowDomain.delete('1');
    expect(WorkFlowDomain.getById('1')).toBeUndefined();
  });

  it('should create a file workflow with ReadImageFile in cache', () => {
    const wf = WorkFlowDomain.create('file');
    expect(wf.id).toBeTruthy();
    expect(wf.name).toBe('新工作流');
    expect(wf.actions).toHaveLength(1);
    expect(wf.actions[0].id).toBeTruthy();
    expect(wf.actions[0].imageActionKey).toBe('ReadImageFile');
    expect(WorkFlowDomain.getById(wf.id)).toEqual(wf);
  });

  it('should create a directory workflow with ReadImageDirectory in cache', () => {
    const wf = WorkFlowDomain.create('directory');
    expect(wf.actions[0].imageActionKey).toBe('ReadImageDirectory');
    expect(WorkFlowDomain.getById(wf.id)?.actions[0].imageActionKey).toBe('ReadImageDirectory');
  });

  it('should map action names for the client view', () => {
    const fileWf = WorkFlowDomain.create('file');
    expect(WorkFlowDomain.toClient(fileWf).actions[0].name).toBe('读取图片');

    const dirWf = WorkFlowDomain.create('directory');
    expect(WorkFlowDomain.toClient(dirWf).actions[0].name).toBe('读取目录图片');
  });

  it('should insert an action at the given index', () => {
    const wf = WorkFlowDomain.create('file');
    WorkFlowDomain.addAction(wf.id, 'SaveImageFile', 0);
    expect(wf.actions.map(action => action.imageActionKey)).toEqual(['SaveImageFile', 'ReadImageFile']);
  });

  it('should append an action when index is omitted', () => {
    const wf = WorkFlowDomain.create('file');
    WorkFlowDomain.addAction(wf.id, 'SaveImageFile');
    expect(wf.actions.map(action => action.imageActionKey)).toEqual(['ReadImageFile', 'SaveImageFile']);
  });

  it('should reorder actions by moving to a later index', () => {
    const wf = WorkFlowDomain.create('file');
    WorkFlowDomain.addAction(wf.id, 'SaveImageFile');
    WorkFlowDomain.addAction(wf.id, 'ReadImageDirectory');
    WorkFlowDomain.moveAction(wf.id, 0, 3);
    expect(wf.actions.map(action => action.imageActionKey)).toEqual([
      'SaveImageFile',
      'ReadImageDirectory',
      'ReadImageFile'
    ]);
  });

  it('should reorder actions by moving to an earlier index', () => {
    const wf = WorkFlowDomain.create('file');
    WorkFlowDomain.addAction(wf.id, 'SaveImageFile');
    WorkFlowDomain.addAction(wf.id, 'ReadImageDirectory');
    WorkFlowDomain.moveAction(wf.id, 2, 0);
    expect(wf.actions.map(action => action.imageActionKey)).toEqual([
      'ReadImageDirectory',
      'ReadImageFile',
      'SaveImageFile'
    ]);
  });

  it('should list saved workflows from file and filter by name', () => {
    const wf: WorkFlow = { id: 'list-test-id', name: '单元测试工作流XYZ', actions: [] };
    try {
      WorkFlowDomain.save(wf);
      expect(WorkFlowDomain.list().some(item => item.id === 'list-test-id')).toBe(true);
      expect(WorkFlowDomain.list('XYZ').some(item => item.id === 'list-test-id')).toBe(true);
      expect(WorkFlowDomain.list('___no_such_workflow___')).toEqual([]);
    } finally {
      WorkFlowDomain.delete('list-test-id');
    }
  });

  it('should throw when starting a missing or empty workflow', async () => {
    await expect(WorkFlowDomain.start('missing-id')).rejects.toThrow('Workflow not found or empty');
    const empty: WorkFlow = { id: 'empty-run-id', name: '空', actions: [] };
    WorkFlowDomain.saveToCache(empty);
    await expect(WorkFlowDomain.start('empty-run-id')).rejects.toThrow('Workflow not found or empty');
  });

  it('should remove an action from the workflow cache', () => {
    const wf = WorkFlowDomain.create('file');
    const actionId = wf.actions[0].id;
    WorkFlowDomain.addAction(wf.id, 'SaveImageFile');
    WorkFlowDomain.removeAction(wf.id, actionId);
    expect(wf.actions).toHaveLength(1);
    expect(wf.actions[0].imageActionKey).toBe('SaveImageFile');
    expect(WorkFlowDomain.getById(wf.id)?.actions[0].imageActionKey).toBe('SaveImageFile');
  });

  it('should evict cache so getById reloads from file', () => {
    const wf: WorkFlow = { id: 'evict-cache-id', name: '文件中的名称', actions: [] };
    try {
      WorkFlowDomain.save(wf);
      WorkFlowDomain.saveToCache({ id: 'evict-cache-id', name: '缓存中的名称', actions: [] });
      expect(WorkFlowDomain.getById('evict-cache-id')?.name).toBe('缓存中的名称');
      WorkFlowDomain.evictFromCache('evict-cache-id');
      expect(WorkFlowDomain.getById('evict-cache-id')?.name).toBe('文件中的名称');
    } finally {
      WorkFlowDomain.delete('evict-cache-id');
    }
  });

  it('should emit all check errors and not start when params are invalid', async () => {
    const wf = WorkFlowDomain.create('file');
    WorkFlowDomain.addAction(wf.id, 'SaveImageFile');
    const errors: ActionEvent[] = [];
    const startSpy = jest.spyOn(ReadImageFile.prototype, 'start');

    await expect(
      WorkFlowDomain.start(wf.id, (event: ActionEvent) => {
        if (event.type === 'error') errors.push(event);
      })
    ).rejects.toThrow('参数检查未通过');

    expect(startSpy).not.toHaveBeenCalled();
    expect(errors.map(item => item.message)).toEqual(expect.arrayContaining([
      '读取图片: 图片文件不能为空',
      '保存图片: 保存目录不能为空'
    ]));
    expect(errors).toHaveLength(2);
    expect(errors.every(item => item.runState === 'error' && item.actionId)).toBe(true);
    expect(errors.map(item => item.actionId)).toEqual([
      wf.actions[0].id,
      wf.actions[1].id
    ]);
    startSpy.mockRestore();
  });

  it('should clear error state for actions that pass check', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'card-image-check-pass-'));
    const filePath = path.join(dir, 'a.png');
    fs.writeFileSync(filePath, Buffer.from([1, 2, 3, 4]));
    const wf = WorkFlowDomain.create('file');
    wf.actions[0].param = { file: filePath };
    WorkFlowDomain.addAction(wf.id, 'SaveImageFile');
    WorkFlowDomain.saveToCache(wf);

    const events: ActionEvent[] = [];
    try {
      await expect(
        WorkFlowDomain.start(wf.id, (event: ActionEvent) => events.push(event))
      ).rejects.toThrow('参数检查未通过');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }

    expect(events).toEqual(expect.arrayContaining([
      expect.objectContaining({
        type: 'status',
        actionId: wf.actions[0].id,
        runState: 'unrun'
      }),
      expect.objectContaining({
        type: 'error',
        actionId: wf.actions[1].id,
        runState: 'error'
      })
    ]));
  });

  it('should start after check passes', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'card-image-start-'));
    const filePath = path.join(dir, 'a.png');
    fs.writeFileSync(filePath, Buffer.from([1, 2, 3, 4]));
    const wf = WorkFlowDomain.create('file');
    wf.actions[0].param = { file: filePath };
    WorkFlowDomain.saveToCache(wf);

    try {
      await WorkFlowDomain.start(wf.id);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
