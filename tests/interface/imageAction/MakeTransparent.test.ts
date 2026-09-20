import * as path from 'path';
import Jimp from 'jimp';
import MakeTransparent, { WHITE_GRAY_HEX, isWhiteGrayHex } from '../../../src/interface/imageAction/MakeTransparent';
import ImageActionFac from '../../../src/interface/imageAction/ImageActionFac';

async function runOnce(action: MakeTransparent, buffer: Buffer, fileName = 'card.jpg') {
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

describe('MakeTransparent', () => {
  it('should be registered in ImageActionFac', () => {
    const action = ImageActionFac.getImageByKey('MakeTransparent');
    expect(action).not.toBeNull();
    expect(action?.getName()).toBe('图片透明化');
  });

  it('should fail check when no color params are provided', () => {
    const action = new MakeTransparent();
    action.setParam({});
    expect(action.check()).toEqual(['图片透明化: 请输入开始/结束颜色，或颜色列表，或勾选白灰色']);
  });

  it('should fail check when only one side of the color range is filled', () => {
    const action = new MakeTransparent();
    action.setParam({ startColor: '#ffffff' });
    expect(action.check()).toEqual(['图片透明化: 开始颜色和结束颜色需要成对填写']);
  });

  it('should fail check on invalid color values', () => {
    const range = new MakeTransparent();
    range.setParam({ startColor: 'red', endColor: '#fff' });
    expect(range.check()).toEqual(['图片透明化: 开始颜色格式错误 red']);

    const list = new MakeTransparent();
    list.setParam({ colors: '#fff, not-a-color' });
    expect(list.check()).toEqual(['图片透明化: 颜色列表格式错误 not-a-color']);
  });

  it('should make listed colors transparent and keep others', async () => {
    const image = new Jimp(2, 1);
    image.setPixelColor(Jimp.rgbaToInt(255, 0, 0, 255), 0, 0);
    image.setPixelColor(Jimp.rgbaToInt(0, 255, 0, 255), 1, 0);
    const buffer = await image.getBufferAsync(Jimp.MIME_PNG);

    const action = new MakeTransparent();
    action.setParam({ colors: '#ff0000' });
    expect(action.check()).toEqual([]);

    const result = await runOnce(action, buffer);
    expect(result.fileName).toBe('card.png');
    expect(result.filePath).toBe(path.join('D:\\images', 'card.png'));

    const out = await Jimp.read(result.buffer);
    expect(Jimp.intToRGBA(out.getPixelColor(0, 0)).a).toBe(0);
    expect(Jimp.intToRGBA(out.getPixelColor(1, 0))).toEqual({ r: 0, g: 255, b: 0, a: 255 });
  });

  it('should make colors in the start-end range transparent', async () => {
    const image = new Jimp(3, 1);
    image.setPixelColor(Jimp.rgbaToInt(10, 10, 10, 255), 0, 0);
    image.setPixelColor(Jimp.rgbaToInt(20, 15, 12, 255), 1, 0);
    image.setPixelColor(Jimp.rgbaToInt(200, 0, 0, 255), 2, 0);
    const buffer = await image.getBufferAsync(Jimp.MIME_PNG);

    const action = new MakeTransparent();
    action.setParam({ startColor: '#0a0a0a', endColor: '#141414' });
    expect(action.check()).toEqual([]);

    const result = await runOnce(action, buffer, 'card.bmp');
    const out = await Jimp.read(result.buffer);
    expect(Jimp.intToRGBA(out.getPixelColor(0, 0)).a).toBe(0);
    expect(Jimp.intToRGBA(out.getPixelColor(1, 0)).a).toBe(0);
    expect(Jimp.intToRGBA(out.getPixelColor(2, 0))).toEqual({ r: 200, g: 0, b: 0, a: 255 });
    expect(result.fileName).toBe('card.png');
  });

  it('should pass check when only whiteGray is checked', () => {
    const action = new MakeTransparent();
    action.setParam({ whiteGray: true });
    expect(action.check()).toEqual([]);
  });

  it('should include known white and gray hex colors', () => {
    expect(WHITE_GRAY_HEX).toEqual(expect.arrayContaining([
      '#FFFFFF', '#F5F5F5', '#C0C0C0', '#808080', '#D3D3D3', '#FEFEFE',
      '#FAFBFC', '#FAFAF8', '#F6F8FA'
    ]));
    expect(isWhiteGrayHex('#fafbfc')).toBe(true);
    expect(isWhiteGrayHex('#fafaf8')).toBe(true);
    expect(isWhiteGrayHex('#F7F8FA')).toBe(true);
    expect(isWhiteGrayHex('#FEFEFE')).toBe(true);
    expect(isWhiteGrayHex('#ff0000')).toBe(false);
  });

  it('should make off-white colors like fafbfc transparent when whiteGray is checked', async () => {
    const image = new Jimp(3, 1);
    image.setPixelColor(Jimp.rgbaToInt(0xfa, 0xfb, 0xfc, 255), 0, 0);
    image.setPixelColor(Jimp.rgbaToInt(0xfa, 0xfa, 0xf8, 255), 1, 0);
    image.setPixelColor(Jimp.rgbaToInt(0, 128, 255, 255), 2, 0);
    const buffer = await image.getBufferAsync(Jimp.MIME_PNG);

    const action = new MakeTransparent();
    action.setParam({ whiteGray: true });
    const result = await runOnce(action, buffer);
    const out = await Jimp.read(result.buffer);
    expect(Jimp.intToRGBA(out.getPixelColor(0, 0)).a).toBe(0);
    expect(Jimp.intToRGBA(out.getPixelColor(1, 0)).a).toBe(0);
    expect(Jimp.intToRGBA(out.getPixelColor(2, 0)).a).toBe(255);
  });

  it('should make preset white/gray and listed colors transparent', async () => {
    const image = new Jimp(3, 1);
    image.setPixelColor(Jimp.rgbaToInt(255, 255, 255, 255), 0, 0);
    image.setPixelColor(Jimp.rgbaToInt(192, 192, 192, 255), 1, 0);
    image.setPixelColor(Jimp.rgbaToInt(255, 0, 0, 255), 2, 0);
    const buffer = await image.getBufferAsync(Jimp.MIME_PNG);

    const action = new MakeTransparent();
    action.setParam({ whiteGray: true, colors: '#ff0000' });
    const result = await runOnce(action, buffer);
    const out = await Jimp.read(result.buffer);
    expect(Jimp.intToRGBA(out.getPixelColor(0, 0)).a).toBe(0);
    expect(Jimp.intToRGBA(out.getPixelColor(1, 0)).a).toBe(0);
    expect(Jimp.intToRGBA(out.getPixelColor(2, 0)).a).toBe(0);
  });

  it('should make near-white pixels transparent when #ffffff is listed', async () => {
    const image = new Jimp(3, 1);
    image.setPixelColor(Jimp.rgbaToInt(255, 255, 255, 255), 0, 0);
    image.setPixelColor(Jimp.rgbaToInt(250, 251, 252, 255), 1, 0);
    image.setPixelColor(Jimp.rgbaToInt(255, 0, 0, 255), 2, 0);
    const buffer = await image.getBufferAsync(Jimp.MIME_PNG);

    const action = new MakeTransparent();
    action.setParam({ colors: '#ffffff' });
    const result = await runOnce(action, buffer);
    const out = await Jimp.read(result.buffer);
    expect(Jimp.intToRGBA(out.getPixelColor(0, 0)).a).toBe(0);
    expect(Jimp.intToRGBA(out.getPixelColor(1, 0)).a).toBe(0);
    expect(Jimp.intToRGBA(out.getPixelColor(2, 0)).a).toBe(255);
  });
});
