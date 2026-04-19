import { ColorItem } from '@/lib/palettes';
import type { BeadCell, ColorStat, PixelizeResult } from '@/types/bead';

/**
 * 解析网格尺寸字符串，返回数字
 * 例如 "52 × 52" → 52
 */
export function parseGridSize(gridSize: string): number {
  const match = gridSize.match(/\d+/);
  return match ? parseInt(match[0], 10) : 52;
}

/**
 * 计算两个 RGB 颜色之间的欧氏距离
 */
function colorDistance(
  r1: number, g1: number, b1: number,
  r2: number, g2: number, b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return dr * dr + dg * dg + db * db; // 省略 sqrt，比较时不影响结果
}

/**
 * 在色库中找到与给定 RGB 最接近的颜色
 */
function findNearestColor(
  r: number,
  g: number,
  b: number,
  palette: ColorItem[]
): ColorItem {
  let minDist = Infinity;
  let nearest = palette[0];

  for (let i = 0; i < palette.length; i++) {
    const c = palette[i];
    const dist = colorDistance(r, g, b, c.rgb.r, c.rgb.g, c.rgb.b);
    if (dist < minDist) {
      minDist = dist;
      nearest = c;
      // 完全匹配提前退出
      if (dist === 0) break;
    }
  }

  return nearest;
}

/**
 * 将图片 URL 加载为 HTMLImageElement（跨域安全）
 */
function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      // 跨域失败时尝试不带 crossOrigin 重新加载
      const img2 = new Image();
      img2.onload = () => resolve(img2);
      img2.onerror = reject;
      img2.src = url;
    };
    img.src = url;
  });
}

/**
 * 进度回调类型
 */
export type ProgressCallback = (step: number, total: number) => void;

/**
 * 核心像素化处理函数
 *
 * @param imageUrl  原始图片 URL（Supabase Storage 公开 URL 或 base64）
 * @param gridSize  网格尺寸字符串，如 "52 × 52"
 * @param palette   色库颜色数组
 * @param onProgress 进度回调（可选）
 * @returns PixelizeResult（色号矩阵 + 色号统计 + 总数）
 */
export async function pixelizeImage(
  imageUrl: string,
  gridSize: string,
  palette: ColorItem[],
  onProgress?: ProgressCallback
): Promise<PixelizeResult> {
  if (!palette || palette.length === 0) {
    throw new Error('色库为空，无法进行颜色匹配');
  }

  const size = parseGridSize(gridSize);

  // Step 1: 加载图片
  const img = await loadImage(imageUrl);
  onProgress?.(1, 4);

  // Step 2: 创建离屏 Canvas，将图片降采样到 size×size
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('无法创建 Canvas 2D 上下文');

  // 使用 imageSmoothingQuality 高质量降采样
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, size, size);
  onProgress?.(2, 4);

  // Step 3: 获取像素数据并做色库最近邻匹配
  const imageData = ctx.getImageData(0, 0, size, size);
  const pixels = imageData.data; // RGBA 数组，长度 = size * size * 4

  const grid: BeadCell[][] = [];
  const countMap: Map<string, { cell: BeadCell; count: number }> = new Map();

  for (let row = 0; row < size; row++) {
    const gridRow: BeadCell[] = [];
    for (let col = 0; col < size; col++) {
      const idx = (row * size + col) * 4;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];
      const a = pixels[idx + 3];

      // 透明像素（alpha < 128）处理为白色（通常是去背后的区域）
      let nearest: ColorItem;
      if (a < 128) {
        // 找最亮的颜色（白色）作为透明区域填充
        nearest = palette.reduce((prev, curr) => {
          const prevBrightness = prev.rgb.r + prev.rgb.g + prev.rgb.b;
          const currBrightness = curr.rgb.r + curr.rgb.g + curr.rgb.b;
          return currBrightness > prevBrightness ? curr : prev;
        });
      } else {
        nearest = findNearestColor(r, g, b, palette);
      }

      const cell: BeadCell = {
        code: nearest.code,
        hex: nearest.hex,
        name: nearest.name_zh,
      };

      gridRow.push(cell);

      // 统计色号
      const existing = countMap.get(nearest.code);
      if (existing) {
        existing.count++;
      } else {
        countMap.set(nearest.code, { cell, count: 1 });
      }
    }
    grid.push(gridRow);
  }

  onProgress?.(3, 4);

  // Step 4: 生成色号统计，按数量降序排列
  const stats: ColorStat[] = Array.from(countMap.values())
    .map(({ cell, count }) => ({
      code: cell.code,
      hex: cell.hex,
      name: cell.name,
      count,
    }))
    .sort((a, b) => b.count - a.count);

  onProgress?.(4, 4);

  return {
    grid,
    stats,
    totalBeads: size * size,
  };
}
