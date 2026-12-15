import { dialogOptionsFor, IMAGE_EXTENSIONS } from '../../src/util/PathPicker';

describe('PathPicker', () => {
  it('should build a folder dialog with openDirectory', () => {
    const options = dialogOptionsFor('folder', 'D:\\images');
    expect(options.title).toBe('选择文件夹');
    expect(options.defaultPath).toBe('D:\\images');
    expect(options.properties).toContain('openDirectory');
    expect((options as any).filters).toBeUndefined();
  });

  it('should build a file dialog with openFile and image filters', () => {
    const options = dialogOptionsFor('file');
    expect(options.title).toBe('选择文件');
    expect(options.properties).toContain('openFile');
    expect(options.properties).toContain('multiSelections');
    expect((options as any).filters.some((filter: { name: string }) => filter.name === 'Images')).toBe(true);
  });

  it('should include common image extensions', () => {
    ['gif', 'bmp', 'tiff', 'tif', 'ico', 'svg', 'avif', 'heic', 'heif', 'jxl', 'tga', 'apng', 'jfif'].forEach((ext) => {
      expect(IMAGE_EXTENSIONS).toContain(ext);
    });
    const options = dialogOptionsFor('file') as { filters: { extensions: string[] }[] };
    expect(options.filters[0].extensions).toEqual(IMAGE_EXTENSIONS);
  });
});
