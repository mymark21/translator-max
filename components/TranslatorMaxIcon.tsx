import React from 'react';

interface TranslatorMaxIconProps {
  size?: number;
  className?: string;
}

const TranslatorMaxIcon: React.FC<TranslatorMaxIconProps> = ({ 
  size = 28, 
  className = "" 
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      // Decorative: it always sits next to the visible "Translator Max" wordmark
      // (see Navbar). Without this, screen readers read the name twice. If the
      // icon is ever used on its own, give that call site an aria-label instead
      // of re-adding a <title> here — a <title> also makes naive crawlers treat
      // it as the document title.
      aria-hidden="true"
      focusable="false"
    >
      {/* 背景：圆角矩形，现代蓝色 */}
      <rect x="0" y="0" width="48" height="48" rx="10" ry="10" fill="#1E90FF"/>

      {/* 皇冠：白色，简洁优雅 */}
      {/* 皇冠底座 */}
      <rect x="8" y="16" width="32" height="3" fill="#FFFFFF"/>
      {/* 皇冠尖峰 */}
      <polygon points="12,16 16,8 20,16" fill="#FFFFFF"/>
      <polygon points="18,16 24,4 30,16" fill="#FFFFFF"/>
      <polygon points="28,16 32,8 36,16" fill="#FFFFFF"/>
      
      {/* T字形主体：白色，与皇冠一体化 */}
      {/* 水平横梁 */}
      <rect x="8" y="19" width="32" height="6" fill="#FFFFFF"/>
      {/* 垂直主干 */}
      <rect x="18" y="25" width="12" height="18" fill="#FFFFFF"/>
    </svg>
  );
};

export default TranslatorMaxIcon; 