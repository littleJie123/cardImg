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

export const DEFAULT_FEATHER_RADIUS = 2;
const MAX_FEATHER_RADIUS = 32;

function gaussianKernel(radius: number): number[] {
  const sigma = Math.max(0.4, radius * 0.5);
  const size = radius * 2 + 1;
  const kernel = new Array<number>(size);
  const s2 = 2 * sigma * sigma;
  let sum = 0;
  for (let i = 0; i < size; i++) {
    const x = i - radius;
    kernel[i] = Math.exp(-(x * x) / s2);
    sum += kernel[i];
  }
  for (let i = 0; i < size; i++) {
    kernel[i] /= sum;
  }
  return kernel;
}

function expandForFeather(image: Jimp, radius: number): Jimp {
  const width = image.bitmap.width;
  const height = image.bitmap.height;
  const expanded = new Jimp(width + radius * 2, height + radius * 2);
  expanded.rgba(true);
  const src = image.bitmap.data;
  const dest = expanded.bitmap.data;
  const newWidth = expanded.bitmap.width;
  const newHeight = expanded.bitmap.height;

  for (let y = 0; y < newHeight; y++) {
    const sy = Math.min(height - 1, Math.max(0, y - radius));
    const insideY = y >= radius && y < radius + height;
    for (let x = 0; x < newWidth; x++) {
      const sx = Math.min(width - 1, Math.max(0, x - radius));
      const inside = insideY && x >= radius && x < radius + width;
      const si = (sy * width + sx) * 4;
      const di = (y * newWidth + x) * 4;
      dest[di] = src[si];
      dest[di + 1] = src[si + 1];
      dest[di + 2] = src[si + 2];
      dest[di + 3] = inside ? src[si + 3] : 0;
    }
  }
  return expanded;
}

function featherAlpha(data: Buffer, width: number, height: number, radius: number) {
  const kernel = gaussianKernel(radius);
  const count = width * height;
  const src = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    src[i] = data[i * 4 + 3];
  }

  const tmp = new Float32Array(count);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let acc = 0;
      for (let k = -radius; k <= radius; k++) {
        const xx = Math.min(width - 1, Math.max(0, x + k));
        acc += src[y * width + xx] * kernel[k + radius];
      }
      tmp[y * width + x] = acc;
    }
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let acc = 0;
      for (let k = -radius; k <= radius; k++) {
        const yy = Math.min(height - 1, Math.max(0, y + k));
        acc += tmp[yy * width + x] * kernel[k + radius];
      }
      data[(y * width + x) * 4 + 3] = Math.max(0, Math.min(255, Math.round(acc)));
    }
  }
}

export default class FeatherTransparent extends ImageAction {
  private done = false;

  getKey(): string {
    return "FeatherTransparent";
  }

  getName(): string {
    return "羽化透明";
  }

  getMetas(): ImageActionMeta[] {
    return [
      {
        label: "半径",
        name: "radius",
        controlType: "input",
        valueType: "number",
        defValue: DEFAULT_FEATHER_RADIUS,
      },
    ];
  }

  protected printStartLog(): string {
    const radius = parseInteger(this.param?.radius) ?? DEFAULT_FEATHER_RADIUS;
    return `正在羽化透明${this.imageBuffer.fileName || "图片"}: 半径${radius}`;
  }

  protected printEndLog(): string {
    return `羽化透明完成: ${this.imageBuffer.fileName}`;
  }

  protected async beforeProcess(): Promise<void> {
    this.done = false;
  }

  check(): string[] {
    const errors = super.check();
    const radiusText = String(this.param?.radius ?? "").trim();
    if (radiusText) {
      const radius = parseInteger(this.param.radius);
      if (radius == null || radius < 1 || radius > MAX_FEATHER_RADIUS) {
        errors.push(`${this.getName()}: 半径必须是1到${MAX_FEATHER_RADIUS}的整数`);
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
      throw new Error("没有可羽化的图片数据");
    }

    const radius = parseInteger(this.param?.radius) ?? DEFAULT_FEATHER_RADIUS;
    if (radius < 1 || radius > MAX_FEATHER_RADIUS) {
      throw new Error(`半径必须是1到${MAX_FEATHER_RADIUS}的整数`);
    }

    const image = await Jimp.read(this.imageBuffer.buffer);
    image.rgba(true);
    const expanded = expandForFeather(image, radius);
    featherAlpha(expanded.bitmap.data, expanded.bitmap.width, expanded.bitmap.height, radius);

    const pngBuffer = await expanded.getBufferAsync(Jimp.MIME_PNG);
    const fileName = withPngExtension(this.imageBuffer.fileName);
    const filePath = this.imageBuffer.filePath
      ? path.join(path.dirname(this.imageBuffer.filePath), withPngExtension(path.basename(this.imageBuffer.filePath)))
      : this.imageBuffer.filePath;

    this.imageBuffer = {
      buffer: pngBuffer,
      fileName,
      filePath,
    };
    return this.imageBuffer;
  }
}
