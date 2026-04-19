/**
 * 单个拼豆格的颜色信息
 */
export interface BeadCell {
  /** 色号，如 "P01" */
  code: string;
  /** 十六进制颜色，如 "#F1F1F1" */
  hex: string;
  /** 颜色中文名称，如 "白色" */
  name: string;
}

/**
 * 色号统计条目
 */
export interface ColorStat {
  /** 色号 */
  code: string;
  /** 十六进制颜色 */
  hex: string;
  /** 颜色中文名称 */
  name: string;
  /** 该色号在图纸中出现的次数 */
  count: number;
}

/**
 * 像素化处理结果
 */
export interface PixelizeResult {
  /** N×N 色号矩阵，grid[row][col] */
  grid: BeadCell[][];
  /** 按 count 降序排列的色号统计列表 */
  stats: ColorStat[];
  /** 总拼豆数（= N * N） */
  totalBeads: number;
}

/**
 * 数据库项目记录（含新增字段）
 */
export interface ProjectRecord {
  id: string;
  title: string;
  original_image_url: string;
  mode: 'original' | 'chibi';
  palette_code: string;
  grid_size: string;
  created_at: string;
  /** 色号矩阵（JSON 存储） */
  pixel_grid_data?: BeadCell[][] | null;
  /** 色号统计（JSON 存储） */
  color_stats?: ColorStat[] | null;
  /** 生成图纸的 Storage URL */
  pattern_image_url?: string | null;
}
