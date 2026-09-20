import * as path from 'path';
import Jimp from 'jimp';
import SplitImage from '../../../src/interface/imageAction/SplitImage';
import ImageActionFac from '../../../src/interface/imageAction/ImageActionFac';

async function collectTiles(action: SplitImage, buffer: Buffer, fileName = 'card.png') {
  (action as any).imageBuffer = {
    buffer,
    fileName,
    filePath: `D:\\images\\${fileName}`
  };
  await (action as any).beforeProcess();
  const tiles: any[] = [];
  while (true) {
    const tile = await (action as any).process();
    if (!tile) break;
    tiles.push(tile);
  }
  return tiles;
}

describe('SplitImage', () => {
  it('should be registered in ImageActionFac', () => {
    const action = ImageActionFac.getImageByKey('SplitImage');
    expect(action).not.toBeNull();
    expect(action?.getName()).toBe('图片分割');
  });

  it('should fail check when cols or rows are missing or invalid', () => {
    const empty = new SplitImage();
    empty.setParam({});
    expect(empty.check()).toEqual(expect.arrayContaining([
      '图片分割: 横向图片数不能为空',
      '图片分割: 竖向图片数不能为空'
    ]));

    const invalid = new SplitImage();
    invalid.setParam({ cols: '0', rows: '1.5' });
    expect(invalid.check()).toEqual(expect.arrayContaining([
      '图片分割: 横向图片数必须是大于0的整数',
      '图片分割: 竖向图片数必须是大于0的整数'
    ]));
  });

  it('should fail check when origin or size is invalid', () => {
    const action = new SplitImage();
    action.setParam({ cols: 2, rows: 2, x: '-1', y: 'a', width: '0', height: '1.2' });
    expect(action.check()).toEqual([
      '图片分割: 分割起点（x）必须是非负整数',
      '图片分割: 分割起点（y）必须是非负整数',
      '图片分割: 分割宽度必须是大于0的整数',
      '图片分割: 分割高度必须是大于0的整数'
    ]);
  });

  it('should split the whole image into a grid', async () => {
    const image = new Jimp(2, 2);
    image.setPixelColor(Jimp.rgbaToInt(255, 0, 0, 255), 0, 0);
    image.setPixelColor(Jimp.rgbaToInt(0, 255, 0, 255), 1, 0);
    image.setPixelColor(Jimp.rgbaToInt(0, 0, 255, 255), 0, 1);
    image.setPixelColor(Jimp.rgbaToInt(255, 255, 255, 255), 1, 1);
    const buffer = await image.getBufferAsync(Jimp.MIME_PNG);

    const action = new SplitImage();
    action.setParam({ cols: 2, rows: 2 });
    expect(action.check()).toEqual([]);

    const tiles = await collectTiles(action, buffer);
    expect(tiles).toHaveLength(4);
    expect(tiles.map((tile) => tile.fileName)).toEqual([
      'card_0_0.png',
      'card_0_1.png',
      'card_1_0.png',
      'card_1_1.png'
    ]);
    expect(tiles[0].filePath).toBe(path.join('D:\\images', 'card_0_0.png'));

    const colors = [];
    for (const tile of tiles) {
      const out = await Jimp.read(tile.buffer);
      expect(out.bitmap.width).toBe(1);
      expect(out.bitmap.height).toBe(1);
      colors.push(Jimp.intToRGBA(out.getPixelColor(0, 0)));
    }
    expect(colors).toEqual([
      { r: 255, g: 0, b: 0, a: 255 },
      { r: 0, g: 255, b: 0, a: 255 },
      { r: 0, g: 0, b: 255, a: 255 },
      { r: 255, g: 255, b: 255, a: 255 }
    ]);
  });

  it('should split only the given region', async () => {
    const image = new Jimp(4, 2, 0x000000ff);
    image.setPixelColor(Jimp.rgbaToInt(255, 0, 0, 255), 2, 0);
    image.setPixelColor(Jimp.rgbaToInt(0, 255, 0, 255), 3, 0);
    image.setPixelColor(Jimp.rgbaToInt(0, 0, 255, 255), 2, 1);
    image.setPixelColor(Jimp.rgbaToInt(255, 255, 0, 255), 3, 1);
    const buffer = await image.getBufferAsync(Jimp.MIME_PNG);

    const action = new SplitImage();
    action.setParam({ cols: 2, rows: 2, x: 2, y: 0, width: 2, height: 2 });
    const tiles = await collectTiles(action, buffer, 'sheet.jpg');

    expect(tiles).toHaveLength(4);
    expect(tiles[0].fileName).toBe('sheet_0_0.jpg');
    const first = await Jimp.read(tiles[0].buffer);
    const last = await Jimp.read(tiles[3].buffer);
    expect(Jimp.intToRGBA(first.getPixelColor(0, 0))).toEqual({ r: 255, g: 0, b: 0, a: 255 });
    expect(Jimp.intToRGBA(last.getPixelColor(0, 0))).toEqual({ r: 255, g: 255, b: 0, a: 255 });
  });
});
