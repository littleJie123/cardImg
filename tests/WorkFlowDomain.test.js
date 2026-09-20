"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const WorkFlowDomain_1 = __importDefault(require("../src/domain/WorkFlowDomain"));
describe('WorkFlowDomain', () => {
    beforeEach(() => {
        // Clear the memory map before each test
        WorkFlowDomain_1.default.workFlowMap.clear();
    });
    it('should saveToCache and get a workflow', () => {
        const wf = { id: '1', name: 'Test', actions: [] };
        WorkFlowDomain_1.default.saveToCache(wf);
        expect(WorkFlowDomain_1.default.getById('1')).toEqual(wf);
    });
    it('should update a workflow using saveToCache', () => {
        const wf = { id: '1', name: 'Test', actions: [] };
        WorkFlowDomain_1.default.saveToCache(wf);
        const updatedWf = { id: '1', name: 'Updated', actions: [] };
        WorkFlowDomain_1.default.saveToCache(updatedWf);
        expect(WorkFlowDomain_1.default.getById('1')?.name).toBe('Updated');
    });
    it('should delete a workflow', () => {
        const wf = { id: '1', name: 'Test', actions: [] };
        WorkFlowDomain_1.default.saveToCache(wf);
        WorkFlowDomain_1.default.delete('1');
        expect(WorkFlowDomain_1.default.getById('1')).toBeUndefined();
    });
});
//# sourceMappingURL=WorkFlowDomain.test.js.map