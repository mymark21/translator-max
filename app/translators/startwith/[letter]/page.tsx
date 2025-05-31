import React from 'react';
import { getAllTranslators } from '../../../../data/translators';
import { Metadata } from 'next';
import ClientLetterFilterPage from './ClientLetterFilterPage';
import { notFound } from 'next/navigation';

interface PageProps {
  params: {
    letter: string;
  };
}

export function generateMetadata({ params }: PageProps): Metadata {
  const letter = params.letter.toLowerCase();
  const isValidLetter = /^[a-z]$/.test(letter) || letter === 'special';
  
  if (!isValidLetter) {
    return {
      title: 'Not Found - Translator Max',
      description: 'The requested page does not exist.'
    };
  }
  
  const displayLetter = letter === 'special' ? '#' : letter.toUpperCase();
  
  return {
    title: `${displayLetter} Translators - Translator Max`,
    description: `Browse all translators starting with ${displayLetter}.`,
  };
}

export default function LetterFilterPage({ params }: PageProps) {
  const letter = params.letter.toLowerCase();
  // 验证letter参数是否有效（单个字母或special）
  const isValidLetter = /^[a-z]$/.test(letter) || letter === 'special';
  
  if (!isValidLetter) {
    notFound();
  }
  
  const allTranslators = getAllTranslators();
  
  return (
    <ClientLetterFilterPage 
      letter={letter} 
      translators={allTranslators} 
    />
  );
} 