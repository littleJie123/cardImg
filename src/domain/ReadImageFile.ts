import { ImageAction, ImageBuffer } from "../interface/ImageAction";
import ImageActionMeta from "../interface/ImageActionMeta";
import * as fs from "fs";
import * as path from "path";

export default class ReadImageFile extends ImageAction {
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
    
  }

  protected async process(): Promise<ImageBuffer | null> {

    const filePath = this.param.file;
    if (!filePath || !fs.existsSync(filePath)) {
        throw new Error(`File not found: ${filePath}`);
    }
    const buffer = fs.readFileSync(filePath);
    return {
      buffer: buffer,
      fileName: path.basename(filePath),
      filePath: filePath,
    };
  }
}
