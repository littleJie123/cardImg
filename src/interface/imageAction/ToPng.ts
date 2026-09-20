import { ImageAction, ImageBuffer } from "../ImageAction";
import ImageActionMeta from "../ImageActionMeta";
import * as path from "path";
import Jimp from "jimp";

function withPngExtension(fileName?: string) {
  if (!fileName) {
    return "image.png";
  }
  return `${path.parse(fileName).name}.png`;
}

export default class ToPng extends ImageAction {
  private done = false;

  getKey(): string {
    return "ToPng";
  }

  getName(): string {
    return "PNG化";
  }

  getMetas(): ImageActionMeta[] {
    return [];
  }

  protected printStartLog(): string {
    return `正在将${this.imageBuffer.fileName || "图片"}转为PNG`;
  }

  protected printEndLog(): string {
    return `已转为PNG: ${this.imageBuffer.fileName}`;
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
      throw new Error("没有可转换的图片数据");
    }

    const image = await Jimp.read(this.imageBuffer.buffer);
    const pngBuffer = await image.getBufferAsync(Jimp.MIME_PNG);
    const fileName = withPngExtension(this.imageBuffer.fileName);
    const filePath = this.imageBuffer.filePath
      ? path.join(path.dirname(this.imageBuffer.filePath), withPngExtension(path.basename(this.imageBuffer.filePath)))
      : this.imageBuffer.filePath;

    this.imageBuffer = {
      buffer: pngBuffer,
      fileName,
      filePath
    };
    return this.imageBuffer;
  }

  check(): string[] {
    return super.check();
  }
}
