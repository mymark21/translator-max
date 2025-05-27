import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Translator } from '../types';
import geopattern from 'geopattern';

interface TranslatorCardProps {
  translator: Translator;
}

const TranslatorCard: React.FC<TranslatorCardProps> = ({ translator }) => {
  // Generate geo pattern based on translator's name
  const rawDataUrl = geopattern.generate(translator.name).toDataUrl();
  const patternUrl = rawDataUrl.slice(5, -2); // Remove url('') wrapper

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden transform transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
      <div className="h-48 overflow-hidden relative">
        <Image
          src={patternUrl}
          alt={`${translator.name} - Translator`}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
      </div>
      <div className="p-6">
        <h3 className="text-xl font-bold text-indigo-800 mb-2">{translator.name}</h3>
        <p className="text-gray-600 mb-4">{translator.shortDescription}</p>
        <Link
          href={`/translator/${translator.id}`}
          className="inline-block bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 transition-colors duration-200"
        >
          Try it out
        </Link>
      </div>
    </div>
  );
};

export default TranslatorCard;
