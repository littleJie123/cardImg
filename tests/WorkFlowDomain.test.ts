import WorkFlowDomain from '../src/domain/WorkFlowDomain';
import WorkFlow from '../src/interface/WorkFlow';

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
});
