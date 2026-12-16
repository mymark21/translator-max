'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search, Check } from 'lucide-react';
import languagesData from '../../data/languages.json';

export interface TargetLanguagePickerProps {
  value: string;
  onChange: (code: string) => void;
  disabled?: boolean;
  className?: string;
  label?: string;
}

export function getTargetLanguageDisplayName(code: string): string {
  const selectedLang = languagesData.languages.find((l) => l.code === code) || {
    code,
    name: code === 'auto' ? 'English' : code,
  };
  return selectedLang.code === 'zh'
    ? '简体中文'
    : selectedLang.code === 'zh-TW'
    ? '繁體中文'
    : selectedLang.name;
}

export const TargetLanguagePicker: React.FC<TargetLanguagePickerProps> = ({
  value,
  onChange,
  disabled = false,
  className = '',
  label = 'Translate to',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const displayName = getTargetLanguageDisplayName(value);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    } else {
      setSearch('');
    }
  }, [isOpen]);

  const filtered = languagesData.languages.filter(
    (l) =>
      l.name.toLowerCase().includes(search.toLowerCase()) ||
      l.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className={`relative inline-flex items-center gap-2 ${className}`} ref={containerRef}>
      {label && <span className="text-[11.5px] text-[#98a0ae] select-none whitespace-nowrap">{label}</span>}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 border border-[#cdd3dd] rounded-lg px-2.5 py-1.5 bg-white text-[12.5px] font-semibold text-[#1d2129] hover:border-[#2f6bff] transition-colors focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed shadow-2xs"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span>{displayName}</span>
        <ChevronDown size={14} className="text-[#98a0ae] shrink-0" />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-[min(240px,calc(100vw-2rem))] sm:w-60 bg-white border border-[#cdd3dd] rounded-lg shadow-lg z-50 py-1.5 text-left animate-in fade-in zoom-in-95 duration-100">
          <div className="px-2 pb-1.5 border-b border-[#e4e7ed]">
            <div className="flex items-center gap-1.5 px-2 py-1 bg-[#f4f5f8] rounded-md text-xs text-[#5c6472]">
              <Search size={13} className="text-[#98a0ae]" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search language..."
                className="bg-transparent border-0 focus:outline-none w-full text-xs text-[#1d2129]"
              />
            </div>
          </div>
          <div className="max-h-60 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <div className="px-3 py-2 text-xs text-[#98a0ae]">No languages found</div>
            ) : (
              filtered.map((lang) => {
                const isSelected = lang.code === value;
                const langLabel =
                  lang.code === 'zh'
                    ? '简体中文 (Chinese Simplified)'
                    : lang.code === 'zh-TW'
                    ? '繁體中文 (Chinese Traditional)'
                    : lang.name;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      onChange(lang.code);
                      setIsOpen(false);
                    }}
                    className={`w-full px-3 py-1.5 text-xs flex items-center justify-between text-left hover:bg-[#eef3ff] hover:text-[#2f6bff] transition-colors ${
                      isSelected ? 'font-semibold text-[#2f6bff] bg-[#eef3ff]/60' : 'text-[#1d2129]'
                    }`}
                  >
                    <span>{langLabel}</span>
                    {isSelected && <Check size={13} className="text-[#2f6bff]" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TargetLanguagePicker;
