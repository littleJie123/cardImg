import { ImageAction, ImageBuffer } from "../ImageAction";
import ImageActionMeta from "../ImageActionMeta";
import * as fs from "fs";
import * as path from "path";

function toFileList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(item => String(item).trim()).filter(Boolean);
  }
  if (value == null) {
    return [];
  }
  return String(value)
    .split(/\r?\n/)
    .map(item => item.trim())
    .filter(Boolean);
}

export default class ReadImageFile extends ImageAction {
  private files: string[] = [];
  private currentIndex = 0;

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
    return `正在读取 ${this.files.length} 个文件`;
  }

  protected printEndLog(): string {
    return `文件读取完成，共 ${this.files.length} 个文件`;
  }

  protected async beforeProcess(): Promise<void> {
    this.files = toFileList(this.param?.file);
    this.currentIndex = 0;
  }

  protected async process(): Promise<ImageBuffer | null> {
    if (this.currentIndex >= this.files.length) {
      return null;
    }

    const filePath = this.files[this.currentIndex++];
    const buffer = fs.readFileSync(filePath);
    return {
      buffer: buffer,
      fileName: path.basename(filePath),
      filePath: filePath,
    };
  }

  check(): string[] {
    const errors = super.check();
    const files = toFileList(this.param?.file);
    for (const filePath of files) {
      if (!fs.existsSync(filePath)) {
        errors.push(`${this.getName()}: 文件不存在 ${filePath}`);
      } else if (!fs.statSync(filePath).isFile()) {
        errors.push(`${this.getName()}: 不是文件 ${filePath}`);
      }
    }
    return errors;
  }
}
