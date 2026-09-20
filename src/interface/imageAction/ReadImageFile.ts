import { ImageAction, ImageBuffer } from "../ImageAction";
import ImageActionMeta from "../ImageActionMeta";
import * as fs from "fs";
import * as path from "path";

export default class ReadImageFile extends ImageAction {
  private done = false;

  getKey(): string {
    return "ReadImageFile";
  }

  getName(): string {
    return "读取图片";
  }

  getMetas(): ImageActionMeta[] {
    return [
      {
        label: "图片文件",
        name: "file",
        controlType: "file",
        notNull: true,
      },
    ];
  }

  protected printStartLog(): string {
    return `正在读取文件: ${this.param.file}`;
  }

  protected printEndLog(): string {
    return `文件读取完成: ${this.imageBuffer.fileName}`;
  }

  protected async beforeProcess(): Promise<void> {
    this.done = false;
  }

  protected async process(): Promise<ImageBuffer | null> {
    if (this.done) {
      return null;
    }
    this.done = true;

    const filePath = this.param.file;
    const buffer = fs.readFileSync(filePath);
    return {
      buffer: buffer,
      fileName: path.basename(filePath),
      filePath: filePath,
    };
  }

  check(): string[] {
    const errors = super.check();
    const filePath = this.param?.file;
    if (filePath && String(filePath).trim()) {
      if (!fs.existsSync(filePath)) {
        errors.push(`${this.getName()}: 文件不存在 ${filePath}`);
      } else if (!fs.statSync(filePath).isFile()) {
        errors.push(`${this.getName()}: 不是文件 ${filePath}`);
      }
    }
    return errors;
  }
}
