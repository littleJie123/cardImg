export type PathPickerKind = 'file' | 'folder';

export const IMAGE_EXTENSIONS = [
  'png', 'apng',
  'jpg', 'jpeg', 'jpe', 'jfif',
  'webp', 'gif',
  'bmp', 'dib',
  'tif', 'tiff',
  'ico', 'cur',
  'svg',
  'avif',
  'heic', 'heif',
  'jxl',
  'tga',
  'jp2',
  'qoi'
];

export const IMAGE_EXTENSIONS_CSV = IMAGE_EXTENSIONS.join(',');

export function dialogOptionsFor(kind: PathPickerKind, defaultPath?: string) {
  if (kind === 'folder') {
    return {
      title: '选择文件夹',
      defaultPath,
      properties: ['openDirectory', 'createDirectory'] as Array<'openDirectory' | 'createDirectory'>
    };
  }

  return {
    title: '选择文件',
    defaultPath,
    properties: ['openFile', 'multiSelections'] as Array<'openFile' | 'multiSelections'>,
    filters: [
      { name: 'Images', extensions: IMAGE_EXTENSIONS },
      { name: 'All Files', extensions: ['*'] }
    ]
  };
}
