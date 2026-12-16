'use client';

import { useState, useEffect } from 'react';
import { checkFontLoaded, FontLoadingMonitor, FontLoadingStatus } from '../../utils/fontUtils';

export default function FontTestPage() {
  const [fontStatus, setFontStatus] = useState<{
    inter: FontLoadingStatus;
    robotoMono: FontLoadingStatus;
  }>({
    inter: FontLoadingStatus.LOADING,
    robotoMono: FontLoadingStatus.LOADING,
  });

  useEffect(() => {
    // 检测 Inter 字体
    const interMonitor = new FontLoadingMonitor('Inter');
    interMonitor.onStatusChange((status) => {
      setFontStatus(prev => ({ ...prev, inter: status }));
    });

    // 检测 Roboto Mono 字体
    const robotoMonitor = new FontLoadingMonitor('Roboto Mono');
    robotoMonitor.onStatusChange((status) => {
      setFontStatus(prev => ({ ...prev, robotoMono: status }));
    });
  }, []);

  const getStatusColor = (status: FontLoadingStatus) => {
    switch (status) {
      case FontLoadingStatus.LOADED:
        return 'text-green-600 bg-green-50';
      case FontLoadingStatus.FAILED:
        return 'text-red-600 bg-red-50';
      default:
        return 'text-yellow-600 bg-yellow-50';
    }
  };

  const getStatusText = (status: FontLoadingStatus) => {
    switch (status) {
      case FontLoadingStatus.LOADED:
        return '已加载';
      case FontLoadingStatus.FAILED:
        return '加载失败';
      default:
        return '加载中...';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-8">字体测试页面</h1>
        
        {/* 字体状态 */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">字体加载状态</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={`p-4 rounded-lg ${getStatusColor(fontStatus.inter)}`}>
              <h3 className="font-semibold">Inter 字体</h3>
              <p>{getStatusText(fontStatus.inter)}</p>
            </div>
            <div className={`p-4 rounded-lg ${getStatusColor(fontStatus.robotoMono)}`}>
              <h3 className="font-semibold">Roboto Mono 字体</h3>
              <p>{getStatusText(fontStatus.robotoMono)}</p>
            </div>
          </div>
        </div>

        {/* 字体预览 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Inter 字体测试 */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">Inter 字体预览</h2>
            <div className="space-y-4">
              <p className="font-inter text-lg">
                The quick brown fox jumps over the lazy dog.
              </p>
              <p className="font-inter text-base">
                快速的棕色狐狸跳过懒惰的狗。
              </p>
              <p className="font-inter text-sm">
                123456789 ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz
              </p>
              <div className="font-inter">
                <h3 className="text-lg font-bold">标题示例</h3>
                <p className="text-slate-600">这是一段正文内容，用来测试字体的可读性和美观度。</p>
              </div>
            </div>
          </div>

          {/* Roboto Mono 字体测试 */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">Roboto Mono 字体预览</h2>
            <div className="space-y-4">
              <code className="font-roboto-mono block p-3 bg-slate-100 rounded text-sm">
                const greeting = "Hello, World!";
              </code>
              <code className="font-roboto-mono block p-3 bg-slate-100 rounded text-sm">
                function calculateSum(a, b) {'{'}
                <br />
                &nbsp;&nbsp;return a + b;
                <br />
                {'}'}
              </code>
              <pre className="font-roboto-mono text-xs bg-slate-900 text-green-400 p-4 rounded overflow-x-auto">
{`npm install @next/font
yarn add @next/font
pnpm add @next/font`}
              </pre>
            </div>
          </div>
        </div>

        {/* 兜底字体测试 */}
        <div className="bg-white rounded-lg shadow-md p-6 mt-8">
          <h2 className="text-xl font-semibold mb-4">兜底字体测试</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold mb-2">使用系统兜底字体</h3>
              <p className="font-inter-fallback text-base">
                这段文字使用系统兜底字体显示，确保在主字体加载失败时仍有良好的可读性。
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-2">等宽兜底字体</h3>
              <code className="font-mono-fallback block p-3 bg-slate-100 rounded text-sm">
                console.log("这是等宽兜底字体");
              </code>
            </div>
          </div>
        </div>

        {/* 中文字体测试 */}
        <div className="bg-white rounded-lg shadow-md p-6 mt-8">
          <h2 className="text-xl font-semibold mb-4">中文字体优化测试</h2>
          <div className="chinese-text space-y-3">
            <h3 className="text-lg font-bold">中文标题测试</h3>
            <p className="text-base">
              这是一段中文测试内容，用来验证中文字体的显示效果。包含了常用的汉字、标点符号，以及一些特殊字符：""''。
            </p>
            <p className="text-sm text-slate-600">
              通过合理的字体栈配置，我们确保在不同操作系统和浏览器中都能获得最佳的中文显示效果。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
} 