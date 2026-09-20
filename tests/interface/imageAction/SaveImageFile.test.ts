import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import SaveImageFile from '../../../src/interface/imageAction/SaveImageFile';

describe('SaveImageFile.check', () => {
  it('should fail when directory is empty', () => {
    const action = new SaveImageFile();
    action.setParam({});
    expect(action.check()).toEqual(['保存图片: 保存目录不能为空']);
  });

  it('should fail when path exists but is not a directory', () => {
    const filePath = path.join(os.tmpdir(), `card-image-save-file-${Date.now()}.png`);
    fs.writeFileSync(filePath, Buffer.from([1]));
    try {
      const action = new SaveImageFile();
      action.setParam({ directory: filePath });
      expect(action.check()).toEqual([`保存图片: 不是目录 ${filePath}`]);
    } finally {
      fs.unlinkSync(filePath);
    }
  });

  it('should pass when directory is missing so it can be created later', () => {
    const dir = path.join(os.tmpdir(), `card-image-save-missing-${Date.now()}`);
    const action = new SaveImageFile();
    action.setParam({ directory: dir });
    expect(action.check()).toEqual([]);
  });
});
