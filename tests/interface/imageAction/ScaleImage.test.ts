import Jimp from 'jimp';
import ScaleImage from '../../../src/interface/imageAction/ScaleImage';
import ImageActionFac from '../../../src/interface/imageAction/ImageActionFac';

async function runOnce(action: ScaleImage, buffer: Buffer, fileName = 'card.png') {
  (action as any).imageBuffer = {
    buffer,
    fileName,
    filePath: `D:\\images\\${fileName}`
  };
  await (action as any).beforeProcess();
  const first = await (action as any).process();
  const second = await (action as any).process();
  expect(second).toBeNull();
  return first;
}

describe('ScaleImage', () => {
  it('should be registered in ImageActionFac', () => {
    const action = ImageActionFac.getImageByKey('ScaleImage');
    expect(action).not.toBeNull();
    expect(action?.getName()).toBe('图片缩放');
  });

  it('should fail check when neither width nor height is provided', () => {
    const action = new ScaleImage();
    action.setParam({});
    expect(action.check()).toEqual(['图片缩放: 请输入宽度或高度']);
  });

  it('should fail check when size is invalid', () => {
    const action = new ScaleImage();
    action.setParam({ width: '0', height: '1.5' });
    expect(action.check()).toEqual([
      '图片缩放: 宽度必须是大于0的整数',
      '图片缩放: 高度必须是大于0的整数'
    ]);
  });

  it('should scale by width and keep aspect ratio', async () => {
    const buffer = await new Jimp(4, 2, 0xff0000ff).getBufferAsync(Jimp.MIME_PNG);
    const action = new ScaleImage();
    action.setParam({ width: 2 });
    expect(action.check()).toEqual([]);

    const result = await runOnce(action, buffer);
    const out = await Jimp.read(result.buffer);
    expect(out.bitmap.width).toBe(2);
    expect(out.bitmap.height).toBe(1);
    expect(result.fileName).toBe('card.png');
  });

  it('should scale by height and keep aspect ratio', async () => {
    const buffer = await new Jimp(4, 2, 0xff0000ff).getBufferAsync(Jimp.MIME_PNG);
    const action = new ScaleImage();
    action.setParam({ height: 4 });
    const result = await runOnce(action, buffer);
    const out = await Jimp.read(result.buffer);
    expect(out.bitmap.width).toBe(8);
    expect(out.bitmap.height).toBe(4);
  });

  it('should scale to fit both width and height without stretching', async () => {
    const buffer = await new Jimp(4, 2, 0xff0000ff).getBufferAsync(Jimp.MIME_PNG);
    const action = new ScaleImage();
    action.setParam({ width: 10, height: 10 });
    const result = await runOnce(action, buffer);
    const out = await Jimp.read(result.buffer);
    expect(out.bitmap.width).toBe(10);
    expect(out.bitmap.height).toBe(5);
  });
});
