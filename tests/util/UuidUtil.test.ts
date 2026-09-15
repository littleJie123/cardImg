import UuidUtil from '../../src/util/UuidUtil';

describe('UuidUtil', () => {
  it('should generate unique UUIDs', () => {
    const uuid1 = UuidUtil.generate();
    const uuid2 = UuidUtil.generate();
    expect(uuid1).not.toBe(uuid2);
    expect(typeof uuid1).toBe('string');
  });
});
