import * as path from 'path';
import Jimp from 'jimp';
import ToPng from '../../../src/interface/imageAction/ToPng';
import ImageActionFac from '../../../src/interface/imageAction/ImageActionFac';

describe('ToPng', () => {
  it('should be registered in ImageActionFac', () => {
    const action = ImageActionFac.getImageByKey('ToPng');
    expect(action).not.toBeNull();
    expect(action?.getName()).toBe('PNG化');
  });

  it('should convert image buffer to png and rename file extension', async () => {
    const jpeg = await new Jimp(2, 2, 0xff0000ff).getBufferAsync(Jimp.MIME_JPEG);
    const action = new ToPng();
    (action as any).imageBuffer = {
      buffer: jpeg,
      fileName: 'card.jpg',
      filePath: 'D:\\images\\card.jpg'
    };
    await (action as any).beforeProcess();
    const first = await (action as any).process();
    expect(first.fileName).toBe('card.png');
    expect(first.filePath).toBe(path.join('D:\\images', 'card.png'));
    expect(first.buffer.slice(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const second = await (action as any).process();
    expect(second).toBeNull();
  });

  it('should pass check because it has no required params', () => {
    const action = new ToPng();
    expect(action.check()).toEqual([]);
  });
});
