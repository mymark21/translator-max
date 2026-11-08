export interface PageSize {
  width: number;
  height: number;
} // 单位 pt

export type PagePresetId = 'A4' | 'A4-landscape' | 'A5' | 'Letter' | 'Legal' | 'custom';

export interface PagePreset {
  id: PagePresetId;
  width: number;
  height: number;
}

// A4 纵向 595.28 x 841.89
export const DEFAULT_PAGE_SIZE: PageSize = {
  width: 595.28,
  height: 841.89,
};

interface StandardPresetDef {
  id: PagePresetId;
  width: number;
  height: number;
}

const PRESETS: StandardPresetDef[] = [
  { id: 'A4', width: 595.28, height: 841.89 },
  { id: 'A4-landscape', width: 841.89, height: 595.28 },
  { id: 'A5', width: 419.53, height: 595.28 },
  { id: 'Letter', width: 612, height: 792 },
  { id: 'Legal', width: 612, height: 1008 },
];

const TOLERANCE_PT = 8;

function roundToTwo(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

export function detectPagePreset(width: number, height: number): PagePreset {
  if (
    typeof width !== 'number' ||
    typeof height !== 'number' ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return {
      id: 'custom',
      width: DEFAULT_PAGE_SIZE.width,
      height: DEFAULT_PAGE_SIZE.height,
    };
  }

  for (const preset of PRESETS) {
    if (
      Math.abs(width - preset.width) <= TOLERANCE_PT &&
      Math.abs(height - preset.height) <= TOLERANCE_PT
    ) {
      return {
        id: preset.id,
        width: preset.width,
        height: preset.height,
      };
    }
  }

  return {
    id: 'custom',
    width: roundToTwo(width),
    height: roundToTwo(height),
  };
}
