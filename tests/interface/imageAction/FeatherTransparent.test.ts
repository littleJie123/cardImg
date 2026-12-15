import * as path from 'path';
import Jimp from 'jimp';
import FeatherTransparent, { DEFAULT_FEATHER_RADIUS } from '../../../src/interface/imageAction/FeatherTransparent';
import ImageActionFac from '../../../src/interface/imageAction/ImageActionFac';

async function runOnce(action: FeatherTransparent, buffer: Buffer, fileName = 'card.png') {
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

describe('FeatherTransparent', () => {
  it('should be registered in ImageActionFac', () => {
    const action = ImageActionFac.getImageByKey('FeatherTransparent');
    expect(action).not.toBeNull();
    expect(action?.getName()).toBe('羽化透明');
  });

  it('should fail check when radius is invalid', () => {
    const zero = new FeatherTransparent();
    zero.setParam({ radius: '0' });
    expect(zero.check()).toEqual(['羽化透明: 半径必须是1到32的整数']);

    const decimal = new FeatherTransparent();
    decimal.setParam({ radius: '1.5' });
    expect(decimal.check()).toEqual(['羽化透明: 半径必须是1到32的整数']);
  });

  it('should pass check when radius is omitted and use the default', () => {
    const action = new FeatherTransparent();
    action.setParam({});
    expect(action.check()).toEqual([]);
    expect(DEFAULT_FEATHER_RADIUS).toBe(2);
  });

  it('should turn a hard 0/255 edge into intermediate alpha', async () => {
    const image = new Jimp(3, 3, 0x00000000);
    image.setPixelColor(Jimp.rgbaToInt(255, 0, 0, 255), 1, 1);
    const buffer = await image.getBufferAsync(Jimp.MIME_PNG);

    const action = new FeatherTransparent();
    action.setParam({ radius: 1 });
    expect(action.check()).toEqual([]);

    const result = await runOnce(action, buffer);
    expect(result.fileName).toBe('card.png');
    const out = await Jimp.read(result.buffer);
    expect(out.bitmap.width).toBe(5);
    expect(out.bitmap.height).toBe(5);

    const center = Jimp.intToRGBA(out.getPixelColor(2, 2));
    const neighbor = Jimp.intToRGBA(out.getPixelColor(1, 2));
    const far = Jimp.intToRGBA(out.getPixelColor(0, 0));
    expect(center.a).toBeGreaterThan(neighbor.a);
    expect(neighbor.a).toBeGreaterThan(0);
    expect(neighbor.a).toBeLessThan(255);
    expect(far.a).toBeLessThan(neighbor.a);
  });

  it('should keep interior pixels opaque and far pixels transparent', async () => {
    const image = new Jimp(7, 7, 0x00000000);
    for (let y = 1; y <= 5; y++) {
      for (let x = 1; x <= 5; x++) {
        image.setPixelColor(Jimp.rgbaToInt(0, 0, 255, 255), x, y);
      }
    }
    const buffer = await image.getBufferAsync(Jimp.MIME_PNG);

    const action = new FeatherTransparent();
    action.setParam({ radius: 1 });
    const result = await runOnce(action, buffer);
    const out = await Jimp.read(result.buffer);
    const interior = Jimp.intToRGBA(out.getPixelColor(4, 4));
    const outside = Jimp.intToRGBA(out.getPixelColor(0, 0));
    expect(interior).toEqual({ r: 0, g: 0, b: 255, a: 255 });
    expect(outside.a).toBe(0);
  });

  it('should soften leftover glow color instead of keeping a hard halo', async () => {
    const image = new Jimp(3, 1, 0x00000000);
    image.setPixelColor(Jimp.rgbaToInt(200, 160, 40, 255), 0, 0);
    image.setPixelColor(Jimp.rgbaToInt(255, 240, 180, 0), 1, 0);
    image.setPixelColor(Jimp.rgbaToInt(255, 240, 180, 0), 2, 0);
    const buffer = await image.getBufferAsync(Jimp.MIME_PNG);

    const action = new FeatherTransparent();
    action.setParam({ radius: 1 });
    const result = await runOnce(action, buffer);
    const out = await Jimp.read(result.buffer);
    const glow = Jimp.intToRGBA(out.getPixelColor(2, 1));
    expect(glow.r).toBeGreaterThan(200);
    expect(glow.g).toBeGreaterThan(150);
    expect(glow.a).toBeGreaterThan(0);
    expect(glow.a).toBeLessThan(255);
  });

  it('should convert the output to png', async () => {
    const buffer = await new Jimp(2, 2, 0xff0000ff).getBufferAsync(Jimp.MIME_PNG);
    const action = new FeatherTransparent();
    action.setParam({ radius: 1 });
    const result = await runOnce(action, buffer, 'card.jpg');
    expect(result.fileName).toBe('card.png');
    expect(result.filePath).toBe(path.join('D:\\images', 'card.png'));
  });
});
