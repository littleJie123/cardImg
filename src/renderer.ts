interface CardImageApi {
  openFile: () => Promise<{
    success: boolean;
    filePath?: string;
    base64?: string;
    fileName?: string;
    error?: string;
    cancelled?: boolean;
  }>;
  saveImage: (data: { base64Data: string; filename: string }) => Promise<{
    success: boolean;
    filePath?: string;
    error?: string;
    cancelled?: boolean;
  }>;
}

interface Window {
  api: CardImageApi;
}

// State variables
let originalImage: HTMLImageElement | null = null;
let processedCanvas: HTMLCanvasElement | null = null; // Stores the current image with transparency applied
let isPickingColor = false;
let pickedColor = { r: 0, g: 0, b: 0 };
let currentTab: 'slice' | 'trans' = 'slice';
let loadedFileName = '';

// DOM Elements
const emptyState = document.getElementById('empty-state') as HTMLDivElement;
const canvasWrapper = document.getElementById('canvas-wrapper') as HTMLDivElement;
const workspaceCanvas = document.getElementById('workspace-canvas') as HTMLCanvasElement;
const infoName = document.getElementById('info-name') as HTMLSpanElement;
const infoSize = document.getElementById('info-size') as HTMLSpanElement;
const btnLoadNative = document.getElementById('btn-load-native') as HTMLButtonElement;
const btnSaveProcessed = document.getElementById('btn-save-processed') as HTMLButtonElement;
const dropOverlay = document.getElementById('drop-overlay') as HTMLDivElement;
const dropZone = document.getElementById('drop-zone') as HTMLDivElement;

// Slice elements
const sliceColsInput = document.getElementById('slice-cols') as HTMLInputElement;
const sliceRowsInput = document.getElementById('slice-rows') as HTMLInputElement;
const chkShowGrid = document.getElementById('chk-show-grid') as HTMLInputElement;
const btnDoSlice = document.getElementById('btn-do-slice') as HTMLButtonElement;
const galleryContainer = document.getElementById('gallery-container') as HTMLDivElement;
const galleryGrid = document.getElementById('gallery-grid') as HTMLDivElement;
const btnSaveAllSlices = document.getElementById('btn-save-all-slices') as HTMLButtonElement;

// Transparency elements
const colorPreviewSwatch = document.getElementById('color-preview-swatch') as HTMLDivElement;
const colorHex = document.getElementById('color-hex') as HTMLSpanElement;
const colorRgb = document.getElementById('color-rgb') as HTMLSpanElement;
const btnPickEye = document.getElementById('btn-pick-eye') as HTMLButtonElement;
const transTolerance = document.getElementById('trans-tolerance') as HTMLInputElement;
const valTolerance = document.getElementById('val-tolerance') as HTMLSpanElement;
const btnApplyTrans = document.getElementById('btn-apply-trans') as HTMLButtonElement;

// Logger console elements
const consoleLogs = document.getElementById('console-logs') as HTMLDivElement;
const clearLogs = document.getElementById('clear-logs') as HTMLSpanElement;

// Slices list stored in memory
interface SlicedImage {
  base64: string;
  name: string;
}
let currentSlices: SlicedImage[] = [];

// Logger Helper
function log(message: string, type: 'info' | 'success' | 'error' = 'info') {
  const time = new Date().toLocaleTimeString();
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;
  entry.innerHTML = `<span class="timestamp">[${time}]</span>${message}`;
  consoleLogs.appendChild(entry);
  consoleLogs.scrollTop = consoleLogs.scrollHeight;
}

// Clear logs
clearLogs.addEventListener('click', () => {
  consoleLogs.innerHTML = '';
  log('控制台已清空。', 'info');
});

// Update Tolerance Slider display
transTolerance.addEventListener('input', () => {
  valTolerance.textContent = transTolerance.value;
});

// Switch Tab Listener
window.addEventListener('tab-change', (e: any) => {
  currentTab = e.detail.tab;
  log(`切换到面板: ${currentTab === 'slice' ? '网格切割' : '色值透明1'}`, 'info');
  if (originalImage) {
    redrawCanvas(chkShowGrid.checked);
  }
});

// Load Image Helper
function loadImage(base64: string, name: string) {
  log(`正在加载图片: ${name}...`, 'info');
  const img = new Image();
  img.src = base64;
  img.onload = () => {
    originalImage = img;
    loadedFileName = name;

    // Reset processed canvas to the original image dimensions
    processedCanvas = document.createElement('canvas');
    processedCanvas.width = img.width;
    processedCanvas.height = img.height;
    const pCtx = processedCanvas.getContext('2d');
    if (pCtx) {
      pCtx.drawImage(img, 0, 0);
    }

    // Update UI elements
    infoName.textContent = name;
    infoSize.textContent = `${img.width} x ${img.height} Px`;

    emptyState.style.display = 'none';
    canvasWrapper.style.display = 'flex';
    btnSaveProcessed.disabled = false;

    // Clear previous slices
    galleryContainer.style.display = 'none';
    galleryGrid.innerHTML = '';
    currentSlices = [];

    // Redraw workspace canvas
    redrawCanvas(chkShowGrid.checked);

    log(`图片加载成功! 尺寸: ${img.width}x${img.height}`, 'success');
  };
  img.onerror = () => {
    log(`图片加载失败! 请确认文件格式是否正确。`, 'error');
  };
}

// Redraw Canvas (with option to draw slicing guidelines)
function redrawCanvas(drawGridLines: boolean) {
  if (!originalImage || !processedCanvas) return;

  workspaceCanvas.width = processedCanvas.width;
  workspaceCanvas.height = processedCanvas.height;

  const ctx = workspaceCanvas.getContext('2d');
  if (!ctx) return;

  // Draw the processed image
  ctx.drawImage(processedCanvas, 0, 0);

  // If in slice tab and show grid checkbox is checked, draw lines
  if (currentTab === 'slice' && drawGridLines) {
    const cols = parseInt(sliceColsInput.value) || 2;
    const rows = parseInt(sliceRowsInput.value) || 2;

    const cellWidth = workspaceCanvas.width / cols;
    const cellHeight = workspaceCanvas.height / rows;

    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = Math.max(1, Math.min(6, workspaceCanvas.width / 400));
    ctx.setLineDash([8, 6]);

    // Draw vertical columns
    for (let i = 1; i < cols; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellWidth, 0);
      ctx.lineTo(i * cellWidth, workspaceCanvas.height);
      ctx.stroke();
    }

    // Draw horizontal rows
    for (let j = 1; j < rows; j++) {
      ctx.beginPath();
      ctx.moveTo(0, j * cellHeight);
      ctx.lineTo(workspaceCanvas.width, j * cellHeight);
      ctx.stroke();
    }

    // Draw grid coordinate texts
    ctx.fillStyle = '#a855f7';
    const fontSize = Math.max(12, Math.min(24, workspaceCanvas.width / 40));
    ctx.font = `bold ${fontSize}px monospace`;
    ctx.textBaseline = 'top';
    
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const text = `${c + 1},${r + 1}`;
        ctx.fillText(text, c * cellWidth + 8, r * cellHeight + 8);
      }
    }
  }
}

// Redraw grid lines instantly when parameters change
sliceColsInput.addEventListener('input', () => {
  if (originalImage) redrawCanvas(chkShowGrid.checked);
});
sliceRowsInput.addEventListener('input', () => {
  if (originalImage) redrawCanvas(chkShowGrid.checked);
});
chkShowGrid.addEventListener('change', () => {
  if (originalImage) redrawCanvas(chkShowGrid.checked);
});

// File input load
btnLoadNative.addEventListener('click', async () => {
  try {
    const res = await window.api.openFile();
    if (res.success && res.base64 && res.fileName) {
      loadImage(res.base64, res.fileName);
    } else if (res.error) {
      log(`选择文件失败: ${res.error}`, 'error');
    }
  } catch (err: any) {
    log(`文件对话框加载异常: ${err.message}`, 'error');
  }
});

// Drag and drop implementation
window.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropOverlay.classList.add('active');
});

dropOverlay.addEventListener('dragleave', (e) => {
  e.preventDefault();
  dropOverlay.classList.remove('active');
});

window.addEventListener('drop', (e) => {
  e.preventDefault();
  dropOverlay.classList.remove('active');

  const files = e.dataTransfer?.files;
  if (files && files.length > 0) {
    const file = files[0];
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          loadImage(event.target.result as string, file.name);
        }
      };
      reader.readAsDataURL(file);
    } else {
      log('只支持图片类型的文件 (PNG, JPG, JPEG, WEBP)', 'error');
    }
  }
});

// Slicing trigger
btnDoSlice.addEventListener('click', () => {
  if (!originalImage || !processedCanvas) {
    log('请先导入图片再进行切割操作!', 'error');
    return;
  }

  const cols = parseInt(sliceColsInput.value) || 2;
  const rows = parseInt(sliceRowsInput.value) || 2;

  log(`开始切割图片: 分割为 ${cols} 列 x ${rows} 行 = ${cols * rows} 个切片`, 'info');

  // Temporarily redraw without guidelines to clip clean content
  redrawCanvas(false);

  const cellWidth = processedCanvas.width / cols;
  const cellHeight = processedCanvas.height / rows;

  galleryGrid.innerHTML = '';
  currentSlices = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sliceCanvas = document.createElement('canvas');
      sliceCanvas.width = cellWidth;
      sliceCanvas.height = cellHeight;
      const sCtx = sliceCanvas.getContext('2d');
      if (sCtx) {
        sCtx.drawImage(
          workspaceCanvas,
          c * cellWidth, r * cellHeight, cellWidth, cellHeight, // Source region
          0, 0, cellWidth, cellHeight // Target region
        );
      }

      const base64 = sliceCanvas.toDataURL('image/png');
      const dotIdx = loadedFileName.lastIndexOf('.');
      const baseNoExt = dotIdx !== -1 ? loadedFileName.substring(0, dotIdx) : loadedFileName;
      const sliceName = `${baseNoExt}_slice_${c + 1}_${r + 1}.png`;

      currentSlices.push({
        base64,
        name: sliceName
      });

      // Gallery Item Template
      const item = document.createElement('div');
      item.className = 'gallery-item';

      const imgContainer = document.createElement('div');
      imgContainer.className = 'gallery-item-img-container';
      const img = document.createElement('img');
      img.src = base64;
      imgContainer.appendChild(img);

      const info = document.createElement('div');
      info.className = 'gallery-item-info';
      info.textContent = `切片 (${c + 1},${r + 1})`;
      info.title = sliceName;

      const saveBtn = document.createElement('button');
      saveBtn.className = 'btn gallery-item-btn';
      saveBtn.textContent = '保存';
      saveBtn.addEventListener('click', async () => {
        try {
          const res = await window.api.saveImage({ base64Data: base64, filename: sliceName });
          if (res.success && res.filePath) {
            log(`切片保存成功: ${res.filePath}`, 'success');
          } else if (res.error) {
            log(`保存切片失败: ${res.error}`, 'error');
          }
        } catch (err: any) {
          log(`保存切片异常: ${err.message}`, 'error');
        }
      });

      item.appendChild(imgContainer);
      item.appendChild(info);
      item.appendChild(saveBtn);
      galleryGrid.appendChild(item);
    }
  }

  // Display the gallery section
  galleryContainer.style.display = 'flex';

  // Restore the visual guidelines on screen canvas
  redrawCanvas(chkShowGrid.checked);

  log(`网格切割完成! 共生成 ${cols * rows} 张高质切片。`, 'success');
});

// Save All Slices sequentially
btnSaveAllSlices.addEventListener('click', async () => {
  if (currentSlices.length === 0) return;
  log(`开始批量导出所有切片 (共 ${currentSlices.length} 个)...`, 'info');

  let successCount = 0;
  for (const slice of currentSlices) {
    try {
      const res = await window.api.saveImage({ base64Data: slice.base64, filename: slice.name });
      if (res.success) {
        successCount++;
      } else if (res.cancelled) {
        log(`用户取消了切片 [${slice.name}] 的保存，已终止后续保存。`, 'info');
        break;
      } else {
        log(`切片 [${slice.name}] 保存失败: ${res.error}`, 'error');
      }
    } catch (err: any) {
      log(`保存 [${slice.name}] 异常: ${err.message}`, 'error');
    }
  }

  if (successCount > 0) {
    log(`批量导出完毕! 成功保存了 ${successCount} 个切片。`, 'success');
  }
});

// Eyedropper toggling
btnPickEye.addEventListener('click', () => {
  isPickingColor = !isPickingColor;
  if (isPickingColor) {
    workspaceCanvas.classList.add('eye-dropper');
    btnPickEye.textContent = '点击画布取色';
    btnPickEye.classList.add('btn-success');
    log('吸管就绪，请在画布上点击取色...', 'info');
  } else {
    resetEyeDropper();
  }
});

function resetEyeDropper() {
  isPickingColor = false;
  workspaceCanvas.classList.remove('eye-dropper');
  btnPickEye.textContent = '吸管工具';
  btnPickEye.classList.remove('btn-success');
}

// Canvas color selection click listener
workspaceCanvas.addEventListener('click', (e) => {
  if (!isPickingColor || !processedCanvas) return;

  const rect = workspaceCanvas.getBoundingClientRect();
  const scaleX = workspaceCanvas.width / rect.width;
  const scaleY = workspaceCanvas.height / rect.height;

  const x = Math.floor((e.clientX - rect.left) * scaleX);
  const y = Math.floor((e.clientY - rect.top) * scaleY);

  const ctx = workspaceCanvas.getContext('2d');
  if (!ctx) return;

  try {
    // Redraw without guidelines temporarily to get pixel values from clean image
    redrawCanvas(false);
    const imgData = ctx.getImageData(x, y, 1, 1).data;
    redrawCanvas(chkShowGrid.checked);

    pickedColor.r = imgData[0];
    pickedColor.g = imgData[1];
    pickedColor.b = imgData[2];

    const hex = rgbToHex(pickedColor.r, pickedColor.g, pickedColor.b);

    // Update UI elements
    colorPreviewSwatch.style.backgroundColor = hex;
    colorHex.textContent = hex;
    colorRgb.textContent = `RGB: ${pickedColor.r}, ${pickedColor.g}, ${pickedColor.b}`;

    log(`吸管取色成功: ${hex} (RGB: ${pickedColor.r}, ${pickedColor.g}, ${pickedColor.b})`, 'success');
  } catch (err: any) {
    log(`获取颜色值异常: ${err.message}`, 'error');
  }

  resetEyeDropper();
});

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (c: number) => {
    const hex = c.toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  return '#' + toHex(r) + toHex(g) + toHex(b).toUpperCase();
}

// Apply Color Key Transparency
btnApplyTrans.addEventListener('click', () => {
  if (!originalImage || !processedCanvas) {
    log('请先导入图片!', 'error');
    return;
  }

  const tolerance = parseInt(transTolerance.value) || 0;
  log(`开始应用色值透明 (目标色: RGB ${pickedColor.r},${pickedColor.g},${pickedColor.b}, 容差: ${tolerance})...`, 'info');

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = originalImage.width;
  tempCanvas.height = originalImage.height;
  const tCtx = tempCanvas.getContext('2d');
  if (!tCtx) return;

  // Use the cached original image as base to avoid quality degradation with multiple applications
  tCtx.drawImage(originalImage, 0, 0);
  const imgData = tCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
  const data = imgData.data;

  const targetR = pickedColor.r;
  const targetG = pickedColor.g;
  const targetB = pickedColor.b;

  let transPixelCount = 0;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const dist = Math.abs(r - targetR) + Math.abs(g - targetG) + Math.abs(b - targetB);

    if (dist <= tolerance) {
      data[i + 3] = 0; // Turn pixel transparent (alpha = 0)
      transPixelCount++;
    }
  }

  tCtx.putImageData(imgData, 0, 0);

  // Overwrite processedCanvas with the transparent image
  const pCtx = processedCanvas.getContext('2d');
  if (pCtx) {
    pCtx.clearRect(0, 0, processedCanvas.width, processedCanvas.height);
    pCtx.drawImage(tempCanvas, 0, 0);
  }

  redrawCanvas(chkShowGrid.checked);

  const percentage = ((transPixelCount / (data.length / 4)) * 100).toFixed(1);
  log(`透明通道应用成功! ${transPixelCount} 个像素点转为透明 (占比: ${percentage}%)。`, 'success');
});

// Save Current Big Image
btnSaveProcessed.addEventListener('click', async () => {
  if (!processedCanvas) return;

  log('正在准备导出处理后的图片...', 'info');

  // Redraw canvas without reference grid lines for final export
  redrawCanvas(false);

  const base64 = workspaceCanvas.toDataURL('image/png'); // Export as PNG to preserve transparency channel
  
  const dotIdx = loadedFileName.lastIndexOf('.');
  const baseNoExt = dotIdx !== -1 ? loadedFileName.substring(0, dotIdx) : loadedFileName;
  const newFileName = `${baseNoExt}_processed.png`;

  // Restore grid reference in UI workspace immediately
  redrawCanvas(chkShowGrid.checked);

  try {
    const res = await window.api.saveImage({ base64Data: base64, filename: newFileName });
    if (res.success && res.filePath) {
      log(`成功导出大图: ${res.filePath}`, 'success');
    } else if (res.error) {
      log(`导出大图失败: ${res.error}`, 'error');
    }
  } catch (err: any) {
    log(`图片保存异常: ${err.message}`, 'error');
  }
});
