import React from 'react';
import Link from 'next/link';

interface AlphabetFilterProps {
  activeLetter?: string;
}

export default function AlphabetFilter({ activeLetter }: AlphabetFilterProps) {
  // 生成A-Z字母表
  const alphabet = Array.from({ length: 26 }, (_, i) => 
    String.fromCharCode(65 + i).toLowerCase()
  );

  return (
    <div className="flex flex-wrap justify-center gap-2 my-6">
      {alphabet.map((letter) => (
        <Link
          key={letter}
          href={`/translators/startwith/${letter}`}
          className={`
            w-8 h-8 flex items-center justify-center rounded-full
            ${activeLetter === letter 
              ? 'bg-indigo-600 text-white' 
              : 'bg-slate-100 text-slate-700 hover:bg-indigo-100 hover:text-indigo-700'}
            transition-colors duration-200
          `}
        >
          {letter.toUpperCase()}
        </Link>
      ))}
      <Link
        href="/translators/startwith/special"
        className={`
          px-3 h-8 flex items-center justify-center rounded-full
          ${activeLetter === 'special' 
            ? 'bg-indigo-600 text-white' 
            : 'bg-slate-100 text-slate-700 hover:bg-indigo-100 hover:text-indigo-700'}
          transition-colors duration-200
        `}
      >
        #
      </Link>
    </div>
  );
} 