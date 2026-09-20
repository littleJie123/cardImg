import { ImageAction, ImageBuffer } from "../ImageAction";
import ImageActionMeta from "../ImageActionMeta";
import * as fs from "fs";
import * as path from "path";
import { IMAGE_EXTENSIONS_CSV } from "../../util/PathPicker";

export default class ReadImageDirectory extends ImageAction {
  private files: string[] = [];
  private currentIndex: number = 0;

  getKey(): string {
    return "ReadImageDirectory";
  }

  getName(): string {
    return "读取目录图片";
  }

  getMetas(): ImageActionMeta[] {
    return [
      {
        label: "图片目录",
        name: "directory",
        controlType: "folder",
        notNull: true,
      },
      {
        label: "扩展名列表 (逗号分隔)",
        name: "extensions",
        controlType: "input",
        defValue: IMAGE_EXTENSIONS_CSV,
      },
    ];
  }

  protected printStartLog(): string {
    return `正在读取目录: ${this.param.directory}`;
  }

  protected printEndLog(): string {
    return `目录读取完成，共 ${this.files.length} 个文件`;
  }

  protected async beforeProcess(): Promise<void> {
    const dirPath = this.param.directory;
    const extensions = (this.param.extensions || IMAGE_EXTENSIONS_CSV).split(",").map(ext => ext.trim().toLowerCase()).filter(Boolean);

    const allFiles = fs.readdirSync(dirPath);
    this.files = allFiles.filter(file => {
      const ext = path.extname(file).slice(1).toLowerCase();
      return extensions.includes(ext);
    }).map(file => path.join(dirPath, file));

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
    const dirPath = this.param?.directory;
    if (dirPath && String(dirPath).trim()) {
      if (!fs.existsSync(dirPath)) {
        errors.push(`${this.getName()}: 目录不存在 ${dirPath}`);
      } else if (!fs.statSync(dirPath).isDirectory()) {
        errors.push(`${this.getName()}: 不是目录 ${dirPath}`);
      }
    }
    const extensions = String(this.param?.extensions ?? IMAGE_EXTENSIONS_CSV).trim();
    if (!extensions) {
      errors.push(`${this.getName()}: 扩展名列表不能为空`);
    }
    return errors;
  }
}
