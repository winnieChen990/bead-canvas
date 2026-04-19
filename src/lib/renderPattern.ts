import type { BeadCell, ColorStat } from '@/types/bead';

/** 每个网格格子的像素大小（成品预览用） */
const PREVIEW_CELL_SIZE = 10;

/** 图纸渲染时每格尺寸 */
const PATTERN_CELL_SIZE = 32;

/** 行列编号区域宽度 */
const LABEL_SIZE = 28;

/** 图纸底部色号总览区每行高度 */
const LEGEND_ROW_HEIGHT = 28;
const LEGEND_COLS = 4;
const LEGEND_SWATCH_SIZE = 16;
const LEGEND_PADDING = 12;

// ─────────────────────────────────────────────
// 工具函数
// ─────────────────────────────────────────────

/**
 * 判断颜色亮度，决定文字用白色还是黑色
 */
function textColorForBg(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  // YIQ 亮度公式
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 128 ? '#333333' : '#FFFFFF';
}

/**
 * 将 Canvas 导出为 Blob
 */
export function canvasToBlob(
  canvas: HTMLCanvasElement,
  type = 'image/png',
  quality = 0.95
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Canvas toBlob 失败'));
      },
      type,
      quality
    );
  });
}

/**
 * 将 Canvas 导出为 Data URL
 */
export function canvasToDataUrl(
  canvas: HTMLCanvasElement,
  type = 'image/png',
  quality = 0.95
): string {
  return canvas.toDataURL(type, quality);
}

// ─────────────────────────────────────────────
// 1. 成品预览 Canvas（纯色块，无文字）
// ─────────────────────────────────────────────

export interface PreviewOptions {
  /** 自定义格子大小（像素），默认 10 */
  cellSize?: number;
  /** 是否绘制网格线，默认 false */
  showGrid?: boolean;
  /** 网格线颜色，默认 'rgba(0,0,0,0.15)' */
  gridColor?: string;
}

/**
 * 渲染成品预览 Canvas（纯色块）
 *
 * @param grid   N×N 色号矩阵
 * @param options 渲染选项
 * @returns HTMLCanvasElement
 */
export function renderPreviewCanvas(
  grid: BeadCell[][],
  options: PreviewOptions = {}
): HTMLCanvasElement {
  const { cellSize = PREVIEW_CELL_SIZE, showGrid = false, gridColor = 'rgba(0,0,0,0.15)' } = options;

  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;

  const canvas = document.createElement('canvas');
  canvas.width = cols * cellSize;
  canvas.height = rows * cellSize;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法创建 Canvas 2D 上下文');

  // 填充每个格子的颜色
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const cell = grid[row][col];
      ctx.fillStyle = cell.hex;
      ctx.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
    }
  }

  // 绘制网格线（可选）
  if (showGrid) {
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 0.5;
    for (let row = 0; row <= rows; row++) {
      ctx.beginPath();
      ctx.moveTo(0, row * cellSize);
      ctx.lineTo(cols * cellSize, row * cellSize);
      ctx.stroke();
    }
    for (let col = 0; col <= cols; col++) {
      ctx.beginPath();
      ctx.moveTo(col * cellSize, 0);
      ctx.lineTo(col * cellSize, rows * cellSize);
      ctx.stroke();
    }
  }

  return canvas;
}

// ─────────────────────────────────────────────
// 2. 带行列编号 + 色号文字的图纸 Canvas
// ─────────────────────────────────────────────

export interface PatternOptions {
  /** 每格像素大小，默认 32 */
  cellSize?: number;
  /** 是否显示色号文字，默认 true */
  showColorCode?: boolean;
  /** 是否显示行列编号，默认 true */
  showLabels?: boolean;
  /** 是否在底部追加色号总览，默认 true */
  showLegend?: boolean;
  /** 图纸标题 */
  title?: string;
}

/**
 * 渲染带标注的专业拼豆图纸 Canvas
 *
 * @param grid   N×N 色号矩阵
 * @param stats  色号统计列表（用于底部总览）
 * @param options 渲染选项
 * @returns HTMLCanvasElement
 */
export function renderPatternCanvas(
  grid: BeadCell[][],
  stats: ColorStat[],
  options: PatternOptions = {}
): HTMLCanvasElement {
  const {
    cellSize = PATTERN_CELL_SIZE,
    showColorCode = true,
    showLabels = true,
    showLegend = true,
    title,
  } = options;

  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;

  const labelW = showLabels ? LABEL_SIZE : 0;
  const labelH = showLabels ? LABEL_SIZE : 0;

  // 计算底部总览高度
  let legendHeight = 0;
  if (showLegend && stats.length > 0) {
    const legendRows = Math.ceil(stats.length / LEGEND_COLS);
    legendHeight = LEGEND_PADDING * 2 + legendRows * LEGEND_ROW_HEIGHT + 40; // 40 = 标题行
  }

  // 标题高度
  const titleHeight = title ? 48 : 0;

  const canvasWidth = labelW + cols * cellSize + 1;
  const canvasHeight = titleHeight + labelH + rows * cellSize + legendHeight + 1;

  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法创建 Canvas 2D 上下文');

  // 背景
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  // ── 标题 ──
  if (title) {
    ctx.fillStyle = '#1a1a2e';
    ctx.font = 'bold 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, canvasWidth / 2, titleHeight / 2);
  }

  const gridOffsetY = titleHeight + labelH;
  const gridOffsetX = labelW;

  // ── 行列编号 ──
  if (showLabels) {
    ctx.fillStyle = '#E8E8F0';
    // 左上角空格
    ctx.fillRect(0, titleHeight, labelW, labelH);

    // 列编号（顶部）
    for (let col = 0; col < cols; col++) {
      const x = gridOffsetX + col * cellSize;
      ctx.fillStyle = col % 2 === 0 ? '#E8E8F0' : '#D8D8E8';
      ctx.fillRect(x, titleHeight, cellSize, labelH);
      ctx.fillStyle = '#555566';
      ctx.font = `bold ${Math.min(11, cellSize / 3)}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(col + 1), x + cellSize / 2, titleHeight + labelH / 2);
    }

    // 行编号（左侧）
    for (let row = 0; row < rows; row++) {
      const y = gridOffsetY + row * cellSize;
      ctx.fillStyle = row % 2 === 0 ? '#E8E8F0' : '#D8D8E8';
      ctx.fillRect(0, y, labelW, cellSize);
      ctx.fillStyle = '#555566';
      ctx.font = `bold ${Math.min(11, cellSize / 3)}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(row + 1), labelW / 2, y + cellSize / 2);
    }
  }

  // ── 格子色块 + 色号文字 ──
  const codeFontSize = Math.max(6, Math.min(10, cellSize / 3.5));

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const cell = grid[row][col];
      const x = gridOffsetX + col * cellSize;
      const y = gridOffsetY + row * cellSize;

      // 填充颜色
      ctx.fillStyle = cell.hex;
      ctx.fillRect(x, y, cellSize, cellSize);

      // 色号文字
      if (showColorCode && cellSize >= 20) {
        ctx.fillStyle = textColorForBg(cell.hex);
        ctx.font = `${codeFontSize}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        // 截断超长色号
        const displayCode = cell.code.length > 6 ? cell.code.slice(0, 6) : cell.code;
        ctx.fillText(displayCode, x + cellSize / 2, y + cellSize / 2);
      }

      // 格子边框
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(x, y, cellSize, cellSize);
    }
  }

  // ── 每10格加粗分隔线（方便数格） ──
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1.5;
  for (let row = 0; row <= rows; row += 10) {
    const y = gridOffsetY + row * cellSize;
    ctx.beginPath();
    ctx.moveTo(gridOffsetX, y);
    ctx.lineTo(gridOffsetX + cols * cellSize, y);
    ctx.stroke();
  }
  for (let col = 0; col <= cols; col += 10) {
    const x = gridOffsetX + col * cellSize;
    ctx.beginPath();
    ctx.moveTo(x, gridOffsetY);
    ctx.lineTo(x, gridOffsetY + rows * cellSize);
    ctx.stroke();
  }

  // ── 外框 ──
  ctx.strokeStyle = '#333344';
  ctx.lineWidth = 2;
  ctx.strokeRect(gridOffsetX, gridOffsetY, cols * cellSize, rows * cellSize);

  // ── 底部色号总览 ──
  if (showLegend && stats.length > 0) {
    const legendY = titleHeight + labelH + rows * cellSize;

    // 总览标题栏
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, legendY, canvasWidth, 36);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('色号总览', LEGEND_PADDING, legendY + 18);
    ctx.textAlign = 'right';
    ctx.fillText(`共 ${stats.length} 种颜色  · 合计 ${stats.reduce((s, c) => s + c.count, 0)} 颗`, canvasWidth - LEGEND_PADDING, legendY + 18);

    // 总览内容
    const contentY = legendY + 36 + LEGEND_PADDING;
    const colWidth = (canvasWidth - LEGEND_PADDING * 2) / LEGEND_COLS;

    stats.forEach((stat, i) => {
      const legendCol = i % LEGEND_COLS;
      const legendRow = Math.floor(i / LEGEND_COLS);
      const x = LEGEND_PADDING + legendCol * colWidth;
      const y = contentY + legendRow * LEGEND_ROW_HEIGHT;

      // 色块
      ctx.fillStyle = stat.hex;
      ctx.fillRect(x, y + (LEGEND_ROW_HEIGHT - LEGEND_SWATCH_SIZE) / 2, LEGEND_SWATCH_SIZE, LEGEND_SWATCH_SIZE);
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(x, y + (LEGEND_ROW_HEIGHT - LEGEND_SWATCH_SIZE) / 2, LEGEND_SWATCH_SIZE, LEGEND_SWATCH_SIZE);

      // 色号 + 名称 + 数量
      ctx.fillStyle = '#1a1a2e';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(stat.code, x + LEGEND_SWATCH_SIZE + 6, y + LEGEND_ROW_HEIGHT / 2 - 5);

      ctx.fillStyle = '#555566';
      ctx.font = '10px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(stat.name, x + LEGEND_SWATCH_SIZE + 6, y + LEGEND_ROW_HEIGHT / 2 + 6);

      ctx.fillStyle = '#333388';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`×${stat.count}`, x + colWidth - 4, y + LEGEND_ROW_HEIGHT / 2);
    });
  }

  return canvas;
}

// ─────────────────────────────────────────────
// 3. 触发浏览器下载
// ─────────────────────────────────────────────

/**
 * 将 Canvas 下载为图片文件
 *
 * @param canvas   要下载的 Canvas
 * @param filename 文件名（含扩展名），默认 'bead-pattern.png'
 * @param type     MIME 类型，默认 'image/png'
 */
export function downloadCanvas(
  canvas: HTMLCanvasElement,
  filename = 'bead-pattern.png',
  type = 'image/png'
): void {
  const dataUrl = canvasToDataUrl(canvas, type);
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * 将 Blob 下载为文件
 */
export function downloadBlob(blob: Blob, filename = 'bead-pattern.png'): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
