'use client';

import React, { useState } from 'react';
import Image from 'next/image';

interface ProductRecommendationProps {
  className?: string;
}

export default function ProductRecommendation({ className = '' }: ProductRecommendationProps) {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div className={`w-full my-8 relative ${className}`}>
      {/* 
        Product recommendation component temporarily disabled to improve user experience
        and reduce advertising clutter. This preserves the component structure for future use.
        Both mobile and desktop versions have been commented out but can be manually re-enabled.
      */}
      
      {/* Mobile CTA Card - Temporarily disabled for better UX */}
      {/* <a 
        href="https://amzn.to/4mGqlRx" 
        target="_blank" 
        rel="noopener noreferrer"
        className="md:hidden block mb-3"
      >
        <div className="bg-black/90 text-white p-3 rounded-lg shadow-xl w-full text-center">
          <div className="text-xs font-medium text-yellow-300 mb-1">
            ⭐ Editor's Pick
          </div>
          <div className="text-xs text-slate-300 mb-1">
            Available on Amazon
          </div>
          <div className="text-xs text-indigo-200 mb-2">
            Fastest AI translator in your pocket!
          </div>
          <div className="text-sm font-bold text-white bg-orange-600 px-3 py-1.5 rounded-md">
            TAP TO BUY NOW
          </div>
        </div>
      </a> */}

      {/* Mobile Image (same as desktop banner) - Temporarily disabled for better UX */}
      {/* <a
        href="https://amzn.to/4mGqlRx"
        target="_blank"
        rel="noopener noreferrer"
        className="md:hidden block"
      >
        <Image
          src="/images/products/product-recommendation-banner.webp"
          alt="Editor's Pick - Available on Amazon"
          width={1200}
          height={200}
          className="w-full h-auto rounded-lg shadow-sm"
          loading="lazy"
          sizes="100vw"
        />
      </a> */}
      
      {/* Desktop Banner with Hover Tooltip - Temporarily disabled for better UX */}
      {/* <a 
        href="https://amzn.to/4mGqlRx" 
        target="_blank" 
        rel="noopener noreferrer"
        className="hidden md:block transition-all duration-300 hover:opacity-95 hover:scale-[1.02] relative"
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        <Image
          src="/images/products/product-recommendation-banner.webp"
          alt="Editor's Pick - Available on Amazon"
          width={1200}
          height={200}
          className="w-full h-auto rounded-lg shadow-sm"
          loading="lazy"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 100vw, 1200px"
        />
        
        {showTooltip && (
          <div className="hidden md:block absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-black/90 text-white p-4 rounded-lg shadow-xl z-10 min-w-[300px] text-center">
            <div className="text-sm font-medium text-yellow-300 mb-1">
              ⭐ Editor's Pick
            </div>
            <div className="text-xs text-slate-300 mb-1">
              Available on Amazon
            </div>
            <div className="text-xs text-indigo-200 mb-3">
              Fastest AI translator in your pocket!
            </div>
            <a 
              href="https://amzn.to/4mGqlRx" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-block text-lg font-bold text-white bg-orange-600 px-4 py-2 rounded-md hover:bg-orange-700 transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              CLICK TO BUY NOW
            </a>
          </div>
        )}
      </a> */}
    </div>
  );
}