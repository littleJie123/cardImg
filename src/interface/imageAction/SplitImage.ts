import { ImageAction, ImageBuffer } from "../ImageAction";
import ImageActionMeta from "../ImageActionMeta";
import * as path from "path";
import Jimp from "jimp";

type TileSpec = { x: number; y: number; width: number; height: number; row: number; col: number };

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

export default class SplitImage extends ImageAction {
  private source: Jimp | null = null;
  private mime: string = Jimp.MIME_PNG;
  private tiles: TileSpec[] = [];
  private currentIndex = 0;

  getKey(): string {
    return "SplitImage";
  }

  getName(): string {
    return "图片分割";
  }

  getMetas(): ImageActionMeta[] {
    return [
      {
        label: "横向图片数",
        name: "cols",
        controlType: "input",
        valueType: "number",
        notNull: true,
      },
      {
        label: "竖向图片数",
        name: "rows",
        controlType: "input",
        valueType: "number",
        notNull: true,
      },
      {
        label: "分割起点（x）",
        name: "x",
        controlType: "input",
        valueType: "number",
      },
      {
        label: "分割起点（y）",
        name: "y",
        controlType: "input",
        valueType: "number",
      },
      {
        label: "分割宽度",
        name: "width",
        controlType: "input",
        valueType: "number",
      },
      {
        label: "分割高度",
        name: "height",
        controlType: "input",
        valueType: "number",
      },
    ];
  }

  protected printStartLog(): string {
    return `正在分割${this.imageBuffer.fileName || "图片"}: ${this.tiles.length} 张`;
  }

  protected printEndLog(): string {
    return `分割完成，共 ${this.tiles.length} 张`;
  }

  check(): string[] {
    const errors = super.check();
    const cols = parseInteger(this.param?.cols);
    const rows = parseInteger(this.param?.rows);
    const xText = String(this.param?.x ?? "").trim();
    const yText = String(this.param?.y ?? "").trim();
    const widthText = String(this.param?.width ?? "").trim();
    const heightText = String(this.param?.height ?? "").trim();

    if (String(this.param?.cols ?? "").trim() && (cols == null || cols < 1)) {
      errors.push(`${this.getName()}: 横向图片数必须是大于0的整数`);
    }
    if (String(this.param?.rows ?? "").trim() && (rows == null || rows < 1)) {
      errors.push(`${this.getName()}: 竖向图片数必须是大于0的整数`);
    }

    if (xText) {
      const x = parseInteger(this.param.x);
      if (x == null || x < 0) {
        errors.push(`${this.getName()}: 分割起点（x）必须是非负整数`);
      }
    }
    if (yText) {
      const y = parseInteger(this.param.y);
      if (y == null || y < 0) {
        errors.push(`${this.getName()}: 分割起点（y）必须是非负整数`);
      }
    }
    if (widthText) {
      const width = parseInteger(this.param.width);
      if (width == null || width < 1) {
        errors.push(`${this.getName()}: 分割宽度必须是大于0的整数`);
      }
    }
    if (heightText) {
      const height = parseInteger(this.param.height);
      if (height == null || height < 1) {
        errors.push(`${this.getName()}: 分割高度必须是大于0的整数`);
      }
    }

    return errors;
  }

  protected async beforeProcess(): Promise<void> {
    if (!this.imageBuffer?.buffer || this.imageBuffer.buffer.length === 0) {
      throw new Error("没有可分割的图片数据");
    }

    const cols = parseInteger(this.param?.cols);
    const rows = parseInteger(this.param?.rows);
    if (cols == null || cols < 1 || rows == null || rows < 1) {
      throw new Error("横向图片数和竖向图片数必须是大于0的整数");
    }

    const image = await Jimp.read(this.imageBuffer.buffer);
    const imageWidth = image.bitmap.width;
    const imageHeight = image.bitmap.height;
    const originX = parseInteger(this.param?.x) ?? 0;
    const originY = parseInteger(this.param?.y) ?? 0;
    const regionWidth = parseInteger(this.param?.width) ?? (imageWidth - originX);
    const regionHeight = parseInteger(this.param?.height) ?? (imageHeight - originY);

    if (originX < 0 || originY < 0 || originX >= imageWidth || originY >= imageHeight) {
      throw new Error(`分割起点超出图片范围 (${originX}, ${originY})`);
    }
    if (originX + regionWidth > imageWidth || originY + regionHeight > imageHeight) {
      throw new Error(`分割区域超出图片范围 ${regionWidth}x${regionHeight}`);
    }

    const tileWidth = Math.floor(regionWidth / cols);
    const tileHeight = Math.floor(regionHeight / rows);
    if (tileWidth < 1 || tileHeight < 1) {
      throw new Error("分割后的图片尺寸无效");
    }

    this.source = image;
    this.mime = image.getMIME();
    this.tiles = [];
    this.currentIndex = 0;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        this.tiles.push({
          x: originX + col * tileWidth,
          y: originY + row * tileHeight,
          width: tileWidth,
          height: tileHeight,
          row,
          col,
        });
      }
    }
  }

  protected async process(): Promise<ImageBuffer | null> {
    if (!this.source || this.currentIndex >= this.tiles.length) {
      return null;
    }

    const spec = this.tiles[this.currentIndex++];
    const tile = this.source.clone().crop(spec.x, spec.y, spec.width, spec.height);
    const buffer = await tile.getBufferAsync(this.mime);
    const parsed = path.parse(this.imageBuffer.fileName || "image.png");
    const ext = parsed.ext || ".png";
    const fileName = `${parsed.name}_${spec.row}_${spec.col}${ext}`;
    const filePath = this.imageBuffer.filePath
      ? path.join(path.dirname(this.imageBuffer.filePath), fileName)
      : this.imageBuffer.filePath;

    return {
      buffer,
      fileName,
      filePath,
    };
  }
}
