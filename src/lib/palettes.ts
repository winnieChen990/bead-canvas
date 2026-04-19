import beadColorsData from '@/data/palettes/bead_colors.json'

export interface ColorItem {
  brand: string;
  code: string;
  name_zh: string;
  hex: string;
  rgb: {
    r: number;
    g: number;
    b: number;
  };
}

export interface Palette {
  code: string;
  name: string;
  colors: ColorItem[];
}

/**
 * 获取所有可用的色库列表
 */
export const getPalettes = (): Palette[] => {
  // 按品牌分组数据
  const brandGroups: { [key: string]: ColorItem[] } = {};

  beadColorsData.forEach((item: ColorItem) => {
    const brandKey = item.brand.toLowerCase();
    if (!brandGroups[brandKey]) {
      brandGroups[brandKey] = [];
    }
    brandGroups[brandKey].push(item);
  });

  // 转换为 Palette 格式
  const palettes: Palette[] = Object.keys(brandGroups).map(brandKey => {
    const colors = brandGroups[brandKey];
    const brandName = colors[0]?.brand || brandKey;

    return {
      code: brandKey,
      name: brandName,
      colors: colors,
    };
  });

  return palettes;
};

/**
 * 根据色库代码获取色库数据
 */
export const getPaletteByCode = (code: string): Palette | undefined => {
  return getPalettes().find(palette => palette.code === code);
};