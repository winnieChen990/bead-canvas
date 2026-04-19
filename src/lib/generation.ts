import { getPaletteByCode } from '@/lib/palettes';
import { pixelizeImage } from '@/lib/pixelize';
import {
  canvasToBlob,
  canvasToDataUrl,
  renderPatternCanvas,
  renderPreviewCanvas,
} from '@/lib/renderPattern';
import { normalizeGridSize } from '@/lib/projects';
import { uploadBlob } from '@/lib/upload';
import type { BeadCell, ColorStat } from '@/types/bead';

const GENERATION_STEPS = [
  '正在读取原图...',
  '正在像素化拆分网格...',
  '正在匹配拼豆色库...',
  '正在统计色号数量...',
  '正在渲染效果图...',
  '正在渲染拼豆图纸...',
  '正在保存图纸...',
] as const;

export interface GenerationProgress {
  step: number;
  total: number;
  label: string;
}

export interface GeneratedProjectAssets {
  grid: BeadCell[][];
  stats: ColorStat[];
  totalBeads: number;
  previewDataUrl: string;
  patternDataUrl: string;
  patternImageUrl: string | null;
  paletteName: string;
  gridSizeLabel: string;
}

interface GenerateProjectAssetsInput {
  projectId?: string;
  imageUrl: string;
  gridSize: string;
  paletteCode: string;
  title?: string;
  onProgress?: (progress: GenerationProgress) => void;
}

const emitProgress = (
  step: number,
  onProgress?: (progress: GenerationProgress) => void
) => {
  onProgress?.({
    step,
    total: GENERATION_STEPS.length,
    label: GENERATION_STEPS[step - 1],
  });
};

export function createPreviewDataUrl(grid: BeadCell[][]): string {
  const canvas = renderPreviewCanvas(grid, {
    cellSize: 12,
    showGrid: true,
    gridColor: 'rgba(255,255,255,0.22)',
  });

  return canvasToDataUrl(canvas);
}

export function createPatternDataUrl(
  grid: BeadCell[][],
  stats: ColorStat[],
  title?: string
): string {
  const canvas = renderPatternCanvas(grid, stats, { title });
  return canvasToDataUrl(canvas);
}

export async function generateProjectAssets(
  input: GenerateProjectAssetsInput
): Promise<GeneratedProjectAssets> {
  console.log('[generateProjectAssets] Starting with input:', {
    projectId: input.projectId,
    imageUrl: input.imageUrl?.substring(0, 50) + '...',
    gridSize: input.gridSize,
    paletteCode: input.paletteCode,
  });

  const palette = getPaletteByCode(input.paletteCode);

  if (!palette) {
    throw new Error(`未找到对应色库 [${input.paletteCode}]，无法生成拼豆图纸`);
  }

  const gridSizeLabel = normalizeGridSize(input.gridSize);
  console.log('[generateProjectAssets] Normalized gridSize to:', gridSizeLabel);

  try {
    emitProgress(1, input.onProgress);
    const pixelized = await pixelizeImage(
      input.imageUrl,
      gridSizeLabel,
      palette.colors,
      (step) => emitProgress(Math.min(step, 4), input.onProgress)
    );
    console.log('[generateProjectAssets] Pixelize complete, grid size:', pixelized.grid.length);

    emitProgress(5, input.onProgress);
    const previewCanvas = renderPreviewCanvas(pixelized.grid, {
      cellSize: 12,
      showGrid: true,
      gridColor: 'rgba(255,255,255,0.22)',
    });
    const previewDataUrl = canvasToDataUrl(previewCanvas);

    emitProgress(6, input.onProgress);
    const patternTitle = input.title || `${palette.name} ${gridSizeLabel} 拼豆图纸`;
    const patternCanvas = renderPatternCanvas(pixelized.grid, pixelized.stats, {
      title: patternTitle,
    });
    const patternDataUrl = canvasToDataUrl(patternCanvas);
    const patternBlob = await canvasToBlob(patternCanvas);
    console.log('[generateProjectAssets] Pattern canvas ready, blob size:', patternBlob.size);

    let patternImageUrl: string | null = null;
    if (input.projectId) {
      emitProgress(7, input.onProgress);
      console.log('[generateProjectAssets] Uploading pattern image for projectId:', input.projectId);
      
      const uploadResult = await uploadBlob(
        patternBlob,
        `pattern-${input.projectId}.png`
      );

      if (uploadResult.success && uploadResult.url) {
        patternImageUrl = uploadResult.url;
        console.log('[generateProjectAssets] Pattern upload success:', patternImageUrl);
      } else {
        console.warn('[generateProjectAssets] Pattern upload failed, will use local dataUrl:', uploadResult.error);
        // 降级处理：上传失败时仍然继续，使用本地 dataUrl
      }
    } else {
      console.log('[generateProjectAssets] No projectId, skipping upload');
    }

    const result = {
      ...pixelized,
      previewDataUrl,
      patternDataUrl,
      patternImageUrl,
      paletteName: palette.name,
      gridSizeLabel,
    };

    console.log('[generateProjectAssets] Complete, returning result');
    return result;
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('[generateProjectAssets] Fatal error:', errorMsg, err);
    throw err;
  }
}
