'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useTranslatorI18n } from './translator/TranslatorI18nProvider';

const GoogleFormComment: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { t } = useTranslatorI18n();

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mt-12">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-2xl font-bold text-gray-800">{t('googleForm.title')}</h3>
      </div>
      
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-2 bg-indigo-600 text-white px-6 py-3 rounded-md hover:bg-indigo-700 transition-colors duration-200 font-medium"
        >
          {t('googleForm.open')}
          <ChevronDown size={18} />
        </button>
      ) : (
        <div>
          <button
            onClick={() => setIsOpen(false)}
            className="inline-flex items-center gap-2 mb-4 text-indigo-600 hover:text-indigo-700 transition-colors duration-200 font-medium"
          >
            {t('googleForm.close')}
            <ChevronUp size={18} />
          </button>
          <div className="w-full">
            <iframe
              src="https://docs.google.com/forms/d/e/1FAIpQLSfEy9wlSYHFbzEt1X0zQkWZT9C6jb9EZuljzDfixw3COqooyw/viewform?embedded=true"
              width="100%"
              height="600"
              frameBorder="0"
              marginHeight={0}
              marginWidth={0}
              className="rounded-md"
            >
              Loading…
            </iframe>
          </div>
        </div>
      )}
    </div>
  );
};

export default GoogleFormComment;
