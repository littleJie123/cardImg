import { ImageAction, ImageBuffer } from "../ImageAction";
import ImageActionMeta from "../ImageActionMeta";
import Jimp from "jimp";

function isFullyTransparentRow(data: Buffer, width: number, y: number): boolean {
  const rowStart = y * width * 4;
  for (let x = 0; x < width; x++) {
    if (data[rowStart + x * 4 + 3] !== 0) {
      return false;
    }
  }
  return true;
}

function isFullyTransparentColumn(data: Buffer, width: number, height: number, x: number): boolean {
  for (let y = 0; y < height; y++) {
    if (data[(y * width + x) * 4 + 3] !== 0) {
      return false;
    }
  }
  return true;
}

export default class CropTransparent extends ImageAction {
  private done = false;

  getKey(): string {
    return "CropTransparent";
  }

  getName(): string {
    return "剪裁透明";
  }

  getMetas(): ImageActionMeta[] {
    return [];
  }

  protected printStartLog(): string {
    return `正在剪裁透明${this.imageBuffer.fileName || "图片"}`;
  }

  protected printEndLog(): string {
    return `剪裁透明完成: ${this.imageBuffer.fileName}`;
  }

  protected async beforeProcess(): Promise<void> {
    this.done = false;
  }

  protected async process(): Promise<ImageBuffer | null> {
    if (this.done) {
      return null;
    }
    this.done = true;

    if (!this.imageBuffer?.buffer || this.imageBuffer.buffer.length === 0) {
      throw new Error("没有可剪裁的图片数据");
    }

    const image = await Jimp.read(this.imageBuffer.buffer);
    image.rgba(true);
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    const src = image.bitmap.data;

    const keptRows: number[] = [];
    for (let y = 0; y < height; y++) {
      if (!isFullyTransparentRow(src, width, y)) {
        keptRows.push(y);
      }
    }

    const keptCols: number[] = [];
    for (let x = 0; x < width; x++) {
      if (!isFullyTransparentColumn(src, width, height, x)) {
        keptCols.push(x);
      }
    }

    if (keptRows.length === 0 || keptCols.length === 0) {
      throw new Error("图片全部透明，无法剪裁");
    }

    if (keptRows.length === height && keptCols.length === width) {
      return this.imageBuffer;
    }

    const newWidth = keptCols.length;
    const newHeight = keptRows.length;
    const cropped = new Jimp(newWidth, newHeight);
    cropped.rgba(true);
    const dest = cropped.bitmap.data;

    for (let ny = 0; ny < newHeight; ny++) {
      const sy = keptRows[ny];
      for (let nx = 0; nx < newWidth; nx++) {
        const sx = keptCols[nx];
        const si = (sy * width + sx) * 4;
        const di = (ny * newWidth + nx) * 4;
        dest[di] = src[si];
        dest[di + 1] = src[si + 1];
        dest[di + 2] = src[si + 2];
        dest[di + 3] = src[si + 3];
      }
    }

    const buffer = await cropped.getBufferAsync(Jimp.MIME_PNG);
    this.imageBuffer = {
      buffer,
      fileName: this.imageBuffer.fileName,
      filePath: this.imageBuffer.filePath,
    };
    return this.imageBuffer;
  }
}
