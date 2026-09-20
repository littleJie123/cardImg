import { ImageAction, ImageBuffer } from "../ImageAction";
import ImageActionMeta from "../ImageActionMeta";
import * as path from "path";
import Jimp from "jimp";

type Rgb = { r: number; g: number; b: number };

function withPngExtension(fileName?: string) {
  if (!fileName) {
    return "image.png";
  }
  return `${path.parse(fileName).name}.png`;
}

function parseColor(value: string): Rgb | null {
  const text = String(value || "").trim();
  if (!text) {
    return null;
  }

  const rgbMatch = text.match(/^rgb\s*\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i);
  if (rgbMatch) {
    const r = Number(rgbMatch[1]);
    const g = Number(rgbMatch[2]);
    const b = Number(rgbMatch[3]);
    if ([r, g, b].some((channel) => channel > 255)) {
      return null;
    }
    return { r, g, b };
  }

  let hex = text.startsWith("#") ? text.slice(1) : text;
  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    hex = hex.split("").map((ch) => ch + ch).join("");
  }
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
    return null;
  }
  return {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16),
  };
}

function parseColorList(value: string): { colors: Rgb[]; invalid: string[] } {
  const colors: Rgb[] = [];
  const invalid: string[] = [];
  const tokens = String(value || "").split(/[,，]/).map((token) => token.trim()).filter(Boolean);
  for (const token of tokens) {
    const color = parseColor(token);
    if (!color) {
      invalid.push(token);
    } else {
      colors.push(color);
    }
  }
  return { colors, invalid };
}

function packRgb(r: number, g: number, b: number) {
  return (r << 16) | (g << 8) | b;
}

/**
 * 常见命名白/灰、界面纸白，以及低饱和近白近灰。
 */
export const WHITE_GRAY_HEX: string[] = [
  "#FFFFFF", "#FFFAFA", "#F8F8FF", "#F5F5F5", "#F0F8FF", "#F0FFF0",
  "#F5FFFA", "#F0FFFF", "#FFF5EE", "#F5F5DC", "#FDF5E6", "#FFFAF0",
  "#FFFFF0", "#FAEBD7", "#FAF0E6", "#FFF0F5", "#FFE4E1", "#FFF8DC",
  "#FFFACD", "#FAFAD2", "#FFEFD5", "#FFEBCD", "#FFFFE0", "#E6E6FA",
  "#F5F5F0", "#FFFFF8", "#F7F7F7", "#F2F2F2", "#EFEFEF", "#EAEAEA",
  "#E8E8E8", "#E6E6E6", "#E5E5E5", "#E0E0E0", "#DEDEDE", "#DADADA",
  "#DCDCDC", "#D3D3D3", "#D0D0D0", "#CCCCCC", "#C8C8C8", "#C0C0C0",
  "#BEBEBE", "#BDBDBD", "#B8B8B8", "#B0B0B0", "#A9A9A9", "#A8A8A8",
  "#A0A0A0", "#999999", "#909090", "#888888", "#808080", "#787878",
  "#777777", "#708090", "#778899", "#696969", "#666666", "#606060",
  "#555555", "#4F4F4F", "#444444", "#404040", "#2F4F4F", "#B0C4DE",
  "#FAFBFC", "#FAFAF8", "#F6F8FA", "#F3F4F6", "#F9FAFB", "#F8F9FA",
  "#F8FAFC", "#F1F5F9", "#F0F4F8", "#EEF2F6", "#E2E8F0", "#CBD5E1",
  "#F4F4F5", "#FAFAF9", "#F5F5F4", "#E4E4E7", "#D4D4D8", "#FCFCFD",
  "#FBFBFA", "#FCFCFA", "#FDFCFA", "#F9F8F6", "#F7F6F3", "#F5F4F1",
  "#F4F3F0", "#F1F0EC", "#F0EFEA", "#EFEDE8", "#E8E6E1", "#F9F7F5",
  "#F6F5F2", "#F3F2EF", "#FFFCF9", "#FEFCF8", "#FBF9F6", "#F8F6F2",
  "#F3F0EA", "#F7F8F9", "#F3F4F5", "#EFF0F1", "#EBECED", "#E8EAED",
  "#DADCE0", "#BDC1C6", "#9AA0A6", "#F4F4F4", "#F3F3F3", "#F1F1F1",
  "#FCFCFC", "#FBFBFB", "#F9F9F9", "#FEFEFE", "#FAFAFA", "#F0F0EE",
  "#EDEDEB", "#EEEEEA", "#E9E9E4", "#E7E5E4", "#D6D3D1", "#F8F8F6",
  "#F6F6F4", "#F3F3F0", "#FFF8F0", "#FFF5F0", "#FFF7F2"
];

const NAMED_WHITE_GRAY_PACKED = new Set<number>();
for (const hex of WHITE_GRAY_HEX) {
  const color = parseColor(hex);
  if (color) {
    NAMED_WHITE_GRAY_PACKED.add(packRgb(color.r, color.g, color.b));
  }
}

function isNearWhiteGray(r: number, g: number, b: number) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const avg = (r + g + b) / 3;
  return (avg >= 0x38 && delta <= 8)
    || (avg >= 0x70 && delta <= 14)
    || (avg >= 0xA0 && delta <= 20)
    || (avg >= 0xC8 && delta <= 28)
    || (avg >= 0xE8 && delta <= 36);
}

export function isWhiteGrayHex(value: string) {
  const color = parseColor(value);
  if (!color) {
    return false;
  }
  return isWhiteGrayPixel(color.r, color.g, color.b);
}

function isWhiteGrayPixel(r: number, g: number, b: number) {
  return NAMED_WHITE_GRAY_PACKED.has(packRgb(r, g, b)) || isNearWhiteGray(r, g, b);
}

function isChecked(value: any): boolean {
  return value === true || value === "true" || value === 1 || value === "1" || value === "on";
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

const DEFAULT_COLOR_TOLERANCE = 16;

function colorClose(pixel: Rgb, target: Rgb, tolerance: number) {
  return Math.abs(pixel.r - target.r) <= tolerance
    && Math.abs(pixel.g - target.g) <= tolerance
    && Math.abs(pixel.b - target.b) <= tolerance;
}

function inRange(pixel: Rgb, start: Rgb, end: Rgb) {
  const between = (value: number, a: number, b: number) => value >= Math.min(a, b) && value <= Math.max(a, b);
  return between(pixel.r, start.r, end.r)
    && between(pixel.g, start.g, end.g)
    && between(pixel.b, start.b, end.b);
}

export default class MakeTransparent extends ImageAction {
  private done = false;

  getKey(): string {
    return "MakeTransparent";
  }

  getName(): string {
    return "图片透明化";
  }

  getMetas(): ImageActionMeta[] {
    return [
      {
        label: "开始颜色",
        name: "startColor",
        controlType: "input",
      },
      {
        label: "结束颜色",
        name: "endColor",
        controlType: "input",
      },
      {
        label: "颜色列表 (逗号分隔)",
        name: "colors",
        controlType: "input",
      },
      {
        label: "容差",
        name: "tolerance",
        controlType: "input",
        valueType: "number",
        defValue: DEFAULT_COLOR_TOLERANCE,
      },
      {
        label: "白灰色",
        name: "whiteGray",
        controlType: "checkbox",
        defValue: false,
      },
    ];
  }

  protected printStartLog(): string {
    return `正在透明化${this.imageBuffer.fileName || "图片"}`;
  }

  protected printEndLog(): string {
    return `透明化完成: ${this.imageBuffer.fileName}`;
  }

  protected async beforeProcess(): Promise<void> {
    this.done = false;
  }

  check(): string[] {
    const errors = super.check();
    const startText = String(this.param?.startColor ?? "").trim();
    const endText = String(this.param?.endColor ?? "").trim();
    const colorsText = String(this.param?.colors ?? "").trim();
    const whiteGray = isChecked(this.param?.whiteGray);

    if (!startText && !endText && !colorsText && !whiteGray) {
      errors.push(`${this.getName()}: 请输入开始/结束颜色，或颜色列表，或勾选白灰色`);
      return errors;
    }

    if (startText || endText) {
      if (!startText || !endText) {
        errors.push(`${this.getName()}: 开始颜色和结束颜色需要成对填写`);
      } else {
        if (!parseColor(startText)) {
          errors.push(`${this.getName()}: 开始颜色格式错误 ${startText}`);
        }
        if (!parseColor(endText)) {
          errors.push(`${this.getName()}: 结束颜色格式错误 ${endText}`);
        }
      }
    }

    if (colorsText) {
      const { invalid } = parseColorList(colorsText);
      if (invalid.length > 0) {
        errors.push(`${this.getName()}: 颜色列表格式错误 ${invalid.join(", ")}`);
      }
    }

    const toleranceText = String(this.param?.tolerance ?? "").trim();
    if (toleranceText) {
      const tolerance = parseInteger(this.param.tolerance);
      if (tolerance == null || tolerance < 0) {
        errors.push(`${this.getName()}: 容差必须是大于等于0的整数`);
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
      throw new Error("没有可透明化的图片数据");
    }

    const start = parseColor(String(this.param?.startColor ?? ""));
    const end = parseColor(String(this.param?.endColor ?? ""));
    const { colors: listedColors } = parseColorList(String(this.param?.colors ?? ""));
    const tolerance = parseInteger(this.param?.tolerance) ?? DEFAULT_COLOR_TOLERANCE;
    const whiteGray = isChecked(this.param?.whiteGray);
    const hasRange = !!(start && end);
    const hasList = listedColors.length > 0 || whiteGray;
    if (!hasRange && !hasList) {
      throw new Error("请输入开始/结束颜色，或颜色列表，或勾选白灰色");
    }

    const image = await Jimp.read(this.imageBuffer.buffer);
    image.rgba(true);
    image.scan(0, 0, image.bitmap.width, image.bitmap.height, function (x, y, idx) {
      const r = this.bitmap.data[idx];
      const g = this.bitmap.data[idx + 1];
      const b = this.bitmap.data[idx + 2];
      const pixel = { r, g, b };
      const matchRange = hasRange && inRange(pixel, start, end);
      const matchList = listedColors.some((color) => colorClose(pixel, color, tolerance));
      const matchWhiteGray = whiteGray && isWhiteGrayPixel(r, g, b);
      if (matchRange || matchList || matchWhiteGray) {
        this.bitmap.data[idx + 3] = 0;
      }
    });

    const pngBuffer = await image.getBufferAsync(Jimp.MIME_PNG);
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
