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

export default class ScaleImage extends ImageAction {
  private done = false;

  getKey(): string {
    return "ScaleImage";
  }

  getName(): string {
    return "图片缩放";
  }

  getMetas(): ImageActionMeta[] {
    return [
      {
        label: "宽度",
        name: "width",
        controlType: "input",
        valueType: "number",
      },
      {
        label: "高度",
        name: "height",
        controlType: "input",
        valueType: "number",
      },
    ];
  }

  protected printStartLog(): string {
    const width = String(this.param?.width ?? "").trim();
    const height = String(this.param?.height ?? "").trim();
    const size = [width && `宽${width}`, height && `高${height}`].filter(Boolean).join(" ");
    return `正在等比例缩放${this.imageBuffer.fileName || "图片"}${size ? `: ${size}` : ""}`;
  }

  protected printEndLog(): string {
    return `缩放完成: ${this.imageBuffer.fileName}`;
  }

  protected async beforeProcess(): Promise<void> {
    this.done = false;
  }

  check(): string[] {
    const errors = super.check();
    const widthText = String(this.param?.width ?? "").trim();
    const heightText = String(this.param?.height ?? "").trim();

    if (!widthText && !heightText) {
      errors.push(`${this.getName()}: 请输入宽度或高度`);
      return errors;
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
      throw new Error("没有可缩放的图片数据");
    }

    const width = parseInteger(this.param?.width);
    const height = parseInteger(this.param?.height);
    if ((width == null || width < 1) && (height == null || height < 1)) {
      throw new Error("请输入宽度或高度");
    }

    const image = await Jimp.read(this.imageBuffer.buffer);
    if (width != null && height != null) {
      image.scaleToFit(width, height);
    } else {
      image.resize(width ?? Jimp.AUTO, height ?? Jimp.AUTO);
    }

    const mime = image.getMIME();
    const buffer = await image.getBufferAsync(mime);
    this.imageBuffer = {
      buffer,
      fileName: this.imageBuffer.fileName,
      filePath: this.imageBuffer.filePath,
    };
    return this.imageBuffer;
  }
}
