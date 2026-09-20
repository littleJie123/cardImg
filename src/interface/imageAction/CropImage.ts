import { ImageAction, ImageBuffer } from "../ImageAction";
import ImageActionMeta from "../ImageActionMeta";
import Jimp from "jimp";

function parseInteger(value: any): number | null {
  if (value == null || String(value).trim() === "") {
    return null;
  }
  const n = Number(String(value).trim());
  if (!Number.isFinite(n) || !Number.isInteger(n)) {
    return null;
  }
  return n;
}

export default class CropImage extends ImageAction {
  private done = false;

  getKey(): string {
    return "CropImage";
  }

  getName(): string {
    return "图片剪裁";
  }

  getMetas(): ImageActionMeta[] {
    return [
      {
        label: "起点(x)",
        name: "x",
        controlType: "input",
        valueType: "number",
        defValue: 0,
      },
      {
        label: "起点（y）",
        name: "y",
        controlType: "input",
        valueType: "number",
        defValue: 0,
      },
      {
        label: "宽度",
        name: "width",
        controlType: "input",
        valueType: "number",
        notNull: true,
      },
      {
        label: "高度",
        name: "height",
        controlType: "input",
        valueType: "number",
        notNull: true,
      },
    ];
  }

  protected printStartLog(): string {
    const x = parseInteger(this.param?.x) ?? 0;
    const y = parseInteger(this.param?.y) ?? 0;
    return `正在剪裁${this.imageBuffer.fileName || "图片"}: (${x}, ${y}) ${this.param?.width}x${this.param?.height}`;
  }

  protected printEndLog(): string {
    return `剪裁完成: ${this.imageBuffer.fileName}`;
  }

  protected async beforeProcess(): Promise<void> {
    this.done = false;
  }

  check(): string[] {
    const errors = super.check();
    const xText = String(this.param?.x ?? "").trim();
    const yText = String(this.param?.y ?? "").trim();
    const widthText = String(this.param?.width ?? "").trim();
    const heightText = String(this.param?.height ?? "").trim();

    if (xText) {
      const x = parseInteger(this.param.x);
      if (x == null || x < 0) {
        errors.push(`${this.getName()}: 起点(x)必须是非负整数`);
      }
    }
    if (yText) {
      const y = parseInteger(this.param.y);
      if (y == null || y < 0) {
        errors.push(`${this.getName()}: 起点（y）必须是非负整数`);
      }
    }
    if (widthText) {
      const width = parseInteger(this.param.width);
      if (width == null || width < 1) {
        errors.push(`${this.getName()}: 宽度必须是大于0的整数`);
      }
    }
    if (heightText) {
      const height = parseInteger(this.param.height);
      if (height == null || height < 1) {
        errors.push(`${this.getName()}: 高度必须是大于0的整数`);
      }
    }

    return errors;
  }

  protected async process(): Promise<ImageBuffer | null> {
    if (this.done) {
      return null;
    }
    this.done = true;

    if (!this.imageBuffer?.buffer || this.imageBuffer.buffer.length === 0) {
      throw new Error("没有可剪裁的图片数据");
    }

    const x = parseInteger(this.param?.x) ?? 0;
    const y = parseInteger(this.param?.y) ?? 0;
    const width = parseInteger(this.param?.width);
    const height = parseInteger(this.param?.height);
    if (width == null || width < 1 || height == null || height < 1) {
      throw new Error("请输入有效的宽度和高度");
    }

    const image = await Jimp.read(this.imageBuffer.buffer);
    const imageWidth = image.bitmap.width;
    const imageHeight = image.bitmap.height;
    if (x < 0 || y < 0 || x >= imageWidth || y >= imageHeight) {
      throw new Error(`剪裁起点超出图片范围 (${x}, ${y})`);
    }
    if (x + width > imageWidth || y + height > imageHeight) {
      throw new Error(`剪裁区域超出图片范围 ${width}x${height}`);
    }

    image.crop(x, y, width, height);
    const buffer = await image.getBufferAsync(image.getMIME());
    this.imageBuffer = {
      buffer,
      fileName: this.imageBuffer.fileName,
      filePath: this.imageBuffer.filePath,
    };
    return this.imageBuffer;
  }
}
