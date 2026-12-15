import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import ReadImageFile from '../../src/interface/imageAction/ReadImageFile';

describe('ReadImageFile', () => {
  it('should return the file once then stop', async () => {
    const filePath = path.join(os.tmpdir(), `card-image-test-${Date.now()}.png`);
    fs.writeFileSync(filePath, Buffer.from([1, 2, 3, 4]));
    try {
      const action = new ReadImageFile();
      action.setParam({ file: filePath });
      await (action as any).beforeProcess();
      const first = await (action as any).process();
      expect(first.filePath).toBe(filePath);
      const second = await (action as any).process();
      expect(second).toBeNull();
    } finally {
      fs.unlinkSync(filePath);
    }
  });

  it('should read multiple files one by one', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'card-image-multi-'));
    const firstPath = path.join(dir, 'a.png');
    const secondPath = path.join(dir, 'b.png');
    fs.writeFileSync(firstPath, Buffer.from([1]));
    fs.writeFileSync(secondPath, Buffer.from([2]));
    try {
      const action = new ReadImageFile();
      action.setParam({ file: [firstPath, secondPath] });
      await (action as any).beforeProcess();
      const first = await (action as any).process();
      const second = await (action as any).process();
      const third = await (action as any).process();
      expect(first.filePath).toBe(firstPath);
      expect(second.filePath).toBe(secondPath);
      expect(third).toBeNull();
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('should fail check when file is empty or missing', () => {
    const empty = new ReadImageFile();
    empty.setParam({});
    expect(empty.check()).toEqual(['读取图片: 图片文件不能为空']);

    const missingPath = path.join(os.tmpdir(), `card-image-missing-${Date.now()}.png`);
    const missing = new ReadImageFile();
    missing.setParam({ file: missingPath });
    expect(missing.check()).toEqual([`读取图片: 文件不存在 ${missingPath}`]);
  });

  it('should fail check when any selected path is not a file', () => {
    const action = new ReadImageFile();
    action.setParam({ file: [os.tmpdir()] });
    expect(action.check()).toEqual([`读取图片: 不是文件 ${os.tmpdir()}`]);
  });

  it('should pass check when files exist', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'card-image-check-multi-'));
    const firstPath = path.join(dir, 'a.png');
    const secondPath = path.join(dir, 'b.png');
    fs.writeFileSync(firstPath, Buffer.from([1]));
    fs.writeFileSync(secondPath, Buffer.from([2]));
    try {
      const action = new ReadImageFile();
      action.setParam({ file: [firstPath, secondPath] });
      expect(action.check()).toEqual([]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
