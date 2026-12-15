import Jimp from 'jimp';
import CropTransparent from '../../../src/interface/imageAction/CropTransparent';
import ImageActionFac from '../../../src/interface/imageAction/ImageActionFac';

async function runOnce(action: CropTransparent, buffer: Buffer, fileName = 'card.png') {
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

describe('CropTransparent', () => {
  it('should be registered in ImageActionFac', () => {
    const action = ImageActionFac.getImageByKey('CropTransparent');
    expect(action).not.toBeNull();
    expect(action?.getName()).toBe('剪裁透明');
  });

  it('should crop fully transparent rows including those in the middle', async () => {
    const image = new Jimp(2, 3, 0x00000000);
    image.setPixelColor(Jimp.rgbaToInt(255, 0, 0, 255), 0, 0);
    image.setPixelColor(Jimp.rgbaToInt(0, 255, 0, 255), 1, 0);
    image.setPixelColor(Jimp.rgbaToInt(0, 0, 255, 255), 0, 2);
    image.setPixelColor(Jimp.rgbaToInt(255, 255, 0, 255), 1, 2);
    const buffer = await image.getBufferAsync(Jimp.MIME_PNG);

    const result = await runOnce(new CropTransparent(), buffer);
    const out = await Jimp.read(result.buffer);
    expect(out.bitmap.width).toBe(2);
    expect(out.bitmap.height).toBe(2);
    expect(Jimp.intToRGBA(out.getPixelColor(0, 0))).toEqual({ r: 255, g: 0, b: 0, a: 255 });
    expect(Jimp.intToRGBA(out.getPixelColor(1, 0))).toEqual({ r: 0, g: 255, b: 0, a: 255 });
    expect(Jimp.intToRGBA(out.getPixelColor(0, 1))).toEqual({ r: 0, g: 0, b: 255, a: 255 });
    expect(Jimp.intToRGBA(out.getPixelColor(1, 1))).toEqual({ r: 255, g: 255, b: 0, a: 255 });
  });

  it('should crop fully transparent columns including those in the middle', async () => {
    const image = new Jimp(3, 2, 0x00000000);
    image.setPixelColor(Jimp.rgbaToInt(255, 0, 0, 255), 0, 0);
    image.setPixelColor(Jimp.rgbaToInt(0, 0, 255, 255), 0, 1);
    image.setPixelColor(Jimp.rgbaToInt(0, 255, 0, 255), 2, 0);
    image.setPixelColor(Jimp.rgbaToInt(255, 255, 0, 255), 2, 1);
    const buffer = await image.getBufferAsync(Jimp.MIME_PNG);

    const result = await runOnce(new CropTransparent(), buffer);
    const out = await Jimp.read(result.buffer);
    expect(out.bitmap.width).toBe(2);
    expect(out.bitmap.height).toBe(2);
    expect(Jimp.intToRGBA(out.getPixelColor(0, 0))).toEqual({ r: 255, g: 0, b: 0, a: 255 });
    expect(Jimp.intToRGBA(out.getPixelColor(1, 0))).toEqual({ r: 0, g: 255, b: 0, a: 255 });
    expect(Jimp.intToRGBA(out.getPixelColor(0, 1))).toEqual({ r: 0, g: 0, b: 255, a: 255 });
    expect(Jimp.intToRGBA(out.getPixelColor(1, 1))).toEqual({ r: 255, g: 255, b: 0, a: 255 });
  });

  it('should crop both fully transparent rows and columns', async () => {
    const image = new Jimp(4, 4, 0x00000000);
    image.setPixelColor(Jimp.rgbaToInt(255, 0, 0, 255), 1, 1);
    image.setPixelColor(Jimp.rgbaToInt(0, 255, 0, 255), 2, 1);
    image.setPixelColor(Jimp.rgbaToInt(0, 0, 255, 255), 1, 2);
    image.setPixelColor(Jimp.rgbaToInt(255, 255, 0, 255), 2, 2);
    const buffer = await image.getBufferAsync(Jimp.MIME_PNG);

    const result = await runOnce(new CropTransparent(), buffer);
    expect(result.fileName).toBe('card.png');
    const out = await Jimp.read(result.buffer);
    expect(out.bitmap.width).toBe(2);
    expect(out.bitmap.height).toBe(2);
    expect(Jimp.intToRGBA(out.getPixelColor(0, 0))).toEqual({ r: 255, g: 0, b: 0, a: 255 });
    expect(Jimp.intToRGBA(out.getPixelColor(1, 0))).toEqual({ r: 0, g: 255, b: 0, a: 255 });
    expect(Jimp.intToRGBA(out.getPixelColor(0, 1))).toEqual({ r: 0, g: 0, b: 255, a: 255 });
    expect(Jimp.intToRGBA(out.getPixelColor(1, 1))).toEqual({ r: 255, g: 255, b: 0, a: 255 });
  });

  it('should keep a row when it has any non-fully-transparent pixel', async () => {
    const image = new Jimp(2, 2, 0x00000000);
    image.setPixelColor(Jimp.rgbaToInt(255, 0, 0, 1), 0, 0);
    image.setPixelColor(Jimp.rgbaToInt(0, 255, 0, 255), 1, 1);
    const buffer = await image.getBufferAsync(Jimp.MIME_PNG);

    const result = await runOnce(new CropTransparent(), buffer);
    const out = await Jimp.read(result.buffer);
    expect(out.bitmap.width).toBe(2);
    expect(out.bitmap.height).toBe(2);
  });

  it('should leave the image unchanged when there is no fully transparent row or column', async () => {
    const image = new Jimp(2, 2, 0xff0000ff);
    image.setPixelColor(Jimp.rgbaToInt(0, 255, 0, 255), 1, 1);
    const buffer = await image.getBufferAsync(Jimp.MIME_PNG);

    const result = await runOnce(new CropTransparent(), buffer);
    const out = await Jimp.read(result.buffer);
    expect(out.bitmap.width).toBe(2);
    expect(out.bitmap.height).toBe(2);
    expect(Jimp.intToRGBA(out.getPixelColor(0, 0))).toEqual({ r: 255, g: 0, b: 0, a: 255 });
    expect(Jimp.intToRGBA(out.getPixelColor(1, 1))).toEqual({ r: 0, g: 255, b: 0, a: 255 });
  });

  it('should throw when the image is fully transparent', async () => {
    const buffer = await new Jimp(2, 2, 0x00000000).getBufferAsync(Jimp.MIME_PNG);
    const action = new CropTransparent();
    (action as any).imageBuffer = { buffer, fileName: 'card.png' };
    await (action as any).beforeProcess();
    await expect((action as any).process()).rejects.toThrow('图片全部透明，无法剪裁');
  });
});
