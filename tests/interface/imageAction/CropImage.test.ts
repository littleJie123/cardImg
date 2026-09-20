import Jimp from 'jimp';
import CropImage from '../../../src/interface/imageAction/CropImage';
import ImageActionFac from '../../../src/interface/imageAction/ImageActionFac';

async function runOnce(action: CropImage, buffer: Buffer, fileName = 'card.png') {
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

describe('CropImage', () => {
  it('should be registered in ImageActionFac', () => {
    const action = ImageActionFac.getImageByKey('CropImage');
    expect(action).not.toBeNull();
    expect(action?.getName()).toBe('图片剪裁');
  });

  it('should fail check when width or height is missing', () => {
    const action = new CropImage();
    action.setParam({});
    expect(action.check()).toEqual(expect.arrayContaining([
      '图片剪裁: 宽度不能为空',
      '图片剪裁: 高度不能为空'
    ]));
  });

  it('should fail check when crop values are invalid', () => {
    const action = new CropImage();
    action.setParam({ x: '-1', y: 'a', width: '0', height: '1.2' });
    expect(action.check()).toEqual([
      '图片剪裁: 起点(x)必须是非负整数',
      '图片剪裁: 起点（y）必须是非负整数',
      '图片剪裁: 宽度必须是大于0的整数',
      '图片剪裁: 高度必须是大于0的整数'
    ]);
  });

  it('should crop from origin when x and y are omitted', async () => {
    const image = new Jimp(4, 2);
    image.setPixelColor(Jimp.rgbaToInt(255, 0, 0, 255), 0, 0);
    image.setPixelColor(Jimp.rgbaToInt(0, 255, 0, 255), 1, 0);
    const buffer = await image.getBufferAsync(Jimp.MIME_PNG);

    const action = new CropImage();
    action.setParam({ width: 1, height: 1 });
    expect(action.check()).toEqual([]);

    const result = await runOnce(action, buffer);
    const out = await Jimp.read(result.buffer);
    expect(out.bitmap.width).toBe(1);
    expect(out.bitmap.height).toBe(1);
    expect(Jimp.intToRGBA(out.getPixelColor(0, 0))).toEqual({ r: 255, g: 0, b: 0, a: 255 });
    expect(result.fileName).toBe('card.png');
  });

  it('should crop the specified region', async () => {
    const image = new Jimp(4, 2, 0x000000ff);
    image.setPixelColor(Jimp.rgbaToInt(0, 0, 255, 255), 2, 1);
    const buffer = await image.getBufferAsync(Jimp.MIME_PNG);

    const action = new CropImage();
    action.setParam({ x: 2, y: 1, width: 2, height: 1 });
    const result = await runOnce(action, buffer);
    const out = await Jimp.read(result.buffer);
    expect(out.bitmap.width).toBe(2);
    expect(out.bitmap.height).toBe(1);
    expect(Jimp.intToRGBA(out.getPixelColor(0, 0))).toEqual({ r: 0, g: 0, b: 255, a: 255 });
  });

  it('should throw when the crop region is out of bounds', async () => {
    const buffer = await new Jimp(2, 2, 0xff0000ff).getBufferAsync(Jimp.MIME_PNG);
    const action = new CropImage();
    action.setParam({ x: 1, y: 0, width: 2, height: 2 });
    (action as any).imageBuffer = { buffer, fileName: 'card.png' };
    await (action as any).beforeProcess();
    await expect((action as any).process()).rejects.toThrow('剪裁区域超出图片范围');
  });
});
