"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const UuidUtil_1 = __importDefault(require("../../src/util/UuidUtil"));
describe('UuidUtil', () => {
    it('should generate unique UUIDs', () => {
        const uuid1 = UuidUtil_1.default.generate();
        const uuid2 = UuidUtil_1.default.generate();
        expect(uuid1).not.toBe(uuid2);
        expect(typeof uuid1).toBe('string');
    });
});
//# sourceMappingURL=UuidUtil.test.js.map