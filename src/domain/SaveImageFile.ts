import { ImageAction, ImageBuffer } from "../interface/ImageAction";
import ImageActionMeta from "../interface/ImageActionMeta";
import * as fs from "fs";
import * as path from "path";

export default class SaveImageFile extends ImageAction {
  getKey(): string {
    return "SaveImageFile";
  }

  getName(): string {
    return "保存图片";
  }

  getMetas(): ImageActionMeta[] {
    return [
      {
        label: "保存目录",
        name: "directory",
        controlType: "folder",
        notNull: true,
      },
    ];
  }

  protected printStartLog(): string {
    return `正在保存文件: ${this.imageBuffer.fileName}`;
  }

  protected printEndLog(): string {
    return `文件保存完成到: ${this.param.directory}`;
  }

  protected async beforeProcess(): Promise<void> {
    const dirPath = this.param.directory;
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  protected async process(): Promise<ImageBuffer | null> {

    const dirPath = this.param.directory;
    const fileName = this.imageBuffer.fileName || `image_${Date.now()}.png`;
    const outputPath = path.join(dirPath, fileName);

    fs.writeFileSync(outputPath, this.imageBuffer.buffer);

    // After saving, we stop the chain for this specific buffer, or pass it on if needed.
    // Based on the workflow design, usually, save is the end, so return null.
    return null;
  }
}
