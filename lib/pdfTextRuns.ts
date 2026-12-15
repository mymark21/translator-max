export type TextRun = { text: string; latin: boolean };

/** true = 用 Helvetica 画；false = 用内嵌 CJK 字体画 */
export function isLatinChar(code: number): boolean {
  return (
    (code >= 0 && code <= 0x00ff) ||
    code === 0x2013 ||
    code === 0x2014 ||
    code === 0x2018 ||
    code === 0x2019 ||
    code === 0x201c ||
    code === 0x201d ||
    code === 0x2026
  );
}

/** 连续同类字符合并成一个 run；空字符串返回 []；相邻 run 不能同类 */
export function splitTextRuns(text: string): TextRun[] {
  if (!text || text.length === 0) {
    return [];
  }

  const runs: TextRun[] = [];
  let currentRunText = '';
  let currentRunIsLatin: boolean | null = null;

  for (const char of text) {
    const code = char.codePointAt(0);
    const latin = code !== undefined && isLatinChar(code);

    if (currentRunIsLatin === null) {
      currentRunIsLatin = latin;
      currentRunText = char;
    } else if (currentRunIsLatin === latin) {
      currentRunText += char;
    } else {
      runs.push({ text: currentRunText, latin: currentRunIsLatin });
      currentRunIsLatin = latin;
      currentRunText = char;
    }
  }

  if (currentRunIsLatin !== null && currentRunText.length > 0) {
    runs.push({ text: currentRunText, latin: currentRunIsLatin });
  }

  return runs;
}

export interface RunFonts<F> {
  latin: F; // Helvetica
  cjk: F; // 内嵌子集字体
}

export interface MeasureFn {
  (text: string, size: number): number;
}

/** 用「按 run 切换字体」的方式测量整段文本宽度 */
export function makeRunMeasurer<F>(
  fonts: RunFonts<F>,
  widthOf: (font: F, text: string, size: number) => number
): MeasureFn {
  return (text: string, size: number): number => {
    if (!text) return 0;
    const runs = splitTextRuns(text);
    let total = 0;
    for (const run of runs) {
      const f = run.latin ? fonts.latin : fonts.cjk;
      total += widthOf(f, run.text, size);
    }
    return total;
  };
}
