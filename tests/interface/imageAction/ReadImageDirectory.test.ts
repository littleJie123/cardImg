import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import ReadImageDirectory from '../../../src/interface/imageAction/ReadImageDirectory';

describe('ReadImageDirectory.check', () => {
  it('should fail when directory is empty or missing', () => {
    const empty = new ReadImageDirectory();
    empty.setParam({});
    expect(empty.check()).toEqual(['读取目录图片: 图片目录不能为空']);

    const missingPath = path.join(os.tmpdir(), `card-image-missing-dir-${Date.now()}`);
    const missing = new ReadImageDirectory();
    missing.setParam({ directory: missingPath });
    expect(missing.check()).toEqual([`读取目录图片: 目录不存在 ${missingPath}`]);
  });

  it('should fail when path is not a directory', () => {
    const filePath = path.join(os.tmpdir(), `card-image-dir-file-${Date.now()}.png`);
    fs.writeFileSync(filePath, Buffer.from([1]));
    try {
      const action = new ReadImageDirectory();
      action.setParam({ directory: filePath });
      expect(action.check()).toEqual([`读取目录图片: 不是目录 ${filePath}`]);
    } finally {
      fs.unlinkSync(filePath);
    }
  });

  it('should fail when extensions are blank', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'card-image-dir-'));
    try {
      const action = new ReadImageDirectory();
      action.setParam({ directory: dir, extensions: '   ' });
      expect(action.check()).toEqual(['读取目录图片: 扩展名列表不能为空']);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('should pass when directory exists', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'card-image-dir-ok-'));
    try {
      const action = new ReadImageDirectory();
      action.setParam({ directory: dir });
      expect(action.check()).toEqual([]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
