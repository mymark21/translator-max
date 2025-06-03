'use client';

import { useEffect } from 'react';
import { initFontDetection } from '../utils/fontUtils';

/**
 * 字体加载器组件
 * 在客户端初始化时检测字体加载状态并应用兜底方案
 */
export default function FontLoader() {
  useEffect(() => {
    // 初始化字体检测
    initFontDetection();

    // 设置字体显示策略
    if (typeof window !== 'undefined' && document.fonts) {
      // 确保字体交换策略生效
      document.fonts.ready.then(() => {
        console.log('All fonts loaded successfully');
      }).catch((error) => {
        console.warn('Font loading error:', error);
      });
    }
  }, []);

  return null; // 这个组件不渲染任何内容
} 