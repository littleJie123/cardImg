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

  it('should fail check when file is empty or missing', () => {
    const empty = new ReadImageFile();
    empty.setParam({});
    expect(empty.check()).toEqual(['读取图片: 图片文件不能为空']);

    const missingPath = path.join(os.tmpdir(), `card-image-missing-${Date.now()}.png`);
    const missing = new ReadImageFile();
    missing.setParam({ file: missingPath });
    expect(missing.check()).toEqual([`读取图片: 文件不存在 ${missingPath}`]);
  });

  it('should fail check when path is not a file', () => {
    const action = new ReadImageFile();
    action.setParam({ file: os.tmpdir() });
    expect(action.check()).toEqual([`读取图片: 不是文件 ${os.tmpdir()}`]);
  });

  it('should pass check when file exists', () => {
    const filePath = path.join(os.tmpdir(), `card-image-check-${Date.now()}.png`);
    fs.writeFileSync(filePath, Buffer.from([1]));
    try {
      const action = new ReadImageFile();
      action.setParam({ file: filePath });
      expect(action.check()).toEqual([]);
    } finally {
      fs.unlinkSync(filePath);
    }
  });
});
