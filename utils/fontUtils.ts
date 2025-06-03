/**
 * 字体加载检测和兜底处理工具
 */

/**
 * 检测字体是否已加载
 * @param fontFamily 字体族名称
 * @returns Promise<boolean> 字体是否加载成功
 */
export function checkFontLoaded(fontFamily: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (!document || !document.fonts) {
      resolve(false);
      return;
    }

    // 检查字体是否已经加载
    if (document.fonts.check(`12px "${fontFamily}"`)) {
      resolve(true);
      return;
    }

    // 等待字体加载完成
    const timeout = setTimeout(() => {
      resolve(false);
    }, 3000); // 3秒超时

    document.fonts.ready.then(() => {
      clearTimeout(timeout);
      resolve(document.fonts.check(`12px "${fontFamily}"`));
    }).catch(() => {
      clearTimeout(timeout);
      resolve(false);
    });
  });
}

/**
 * 应用字体兜底类名
 * @param element 目标元素
 * @param fallbackClass 兜底类名
 */
export function applyFontFallback(element: HTMLElement, fallbackClass: string) {
  if (element && !element.classList.contains(fallbackClass)) {
    element.classList.add(fallbackClass);
  }
}

/**
 * 初始化字体检测
 */
export function initFontDetection() {
  if (typeof window === 'undefined') return;

  // 检测主字体
  checkFontLoaded('Inter').then((loaded) => {
    if (!loaded) {
      console.warn('Inter font failed to load, applying fallback');
      document.documentElement.classList.add('font-inter-fallback');
    }
  });

  // 检测等宽字体
  checkFontLoaded('Roboto Mono').then((loaded) => {
    if (!loaded) {
      console.warn('Roboto Mono font failed to load, applying fallback');
      document.documentElement.classList.add('font-mono-fallback');
    }
  });
}

/**
 * 字体加载状态枚举
 */
export enum FontLoadingStatus {
  LOADING = 'loading',
  LOADED = 'loaded',
  FAILED = 'failed'
}

/**
 * 字体加载状态监听器
 */
export class FontLoadingMonitor {
  private status: FontLoadingStatus = FontLoadingStatus.LOADING;
  private callbacks: Array<(status: FontLoadingStatus) => void> = [];

  constructor(private fontFamily: string) {
    this.checkFont();
  }

  private async checkFont() {
    try {
      const loaded = await checkFontLoaded(this.fontFamily);
      this.status = loaded ? FontLoadingStatus.LOADED : FontLoadingStatus.FAILED;
    } catch {
      this.status = FontLoadingStatus.FAILED;
    }
    
    this.notifyCallbacks();
  }

  private notifyCallbacks() {
    this.callbacks.forEach(callback => callback(this.status));
  }

  public onStatusChange(callback: (status: FontLoadingStatus) => void) {
    this.callbacks.push(callback);
    // 如果状态已确定，立即调用回调
    if (this.status !== FontLoadingStatus.LOADING) {
      callback(this.status);
    }
  }

  public getStatus(): FontLoadingStatus {
    return this.status;
  }
} 