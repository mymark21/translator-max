'use client';

import React, { useEffect, useState } from 'react';
import { MessageSquareQuote, Sparkles } from 'lucide-react';

interface CommentNudgeBannerProps {
  burstKey: number;
  onCommentClick: () => void;
  visible: boolean;
}

const ribbonPieces = [
  { left: '4%', delay: '0ms', duration: '1050ms', rotate: '-22deg', color: '#fb7185' },
  { left: '10%', delay: '120ms', duration: '1260ms', rotate: '16deg', color: '#f59e0b' },
  { left: '17%', delay: '40ms', duration: '1180ms', rotate: '-12deg', color: '#38bdf8' },
  { left: '24%', delay: '180ms', duration: '1090ms', rotate: '18deg', color: '#818cf8' },
  { left: '31%', delay: '90ms', duration: '1320ms', rotate: '-16deg', color: '#14b8a6' },
  { left: '39%', delay: '210ms', duration: '1140ms', rotate: '12deg', color: '#f97316' },
  { left: '47%', delay: '60ms', duration: '1240ms', rotate: '-20deg', color: '#e879f9' },
  { left: '55%', delay: '170ms', duration: '1200ms', rotate: '14deg', color: '#22c55e' },
  { left: '63%', delay: '30ms', duration: '1110ms', rotate: '-14deg', color: '#f43f5e' },
  { left: '71%', delay: '140ms', duration: '1280ms', rotate: '20deg', color: '#06b6d4' },
  { left: '79%', delay: '80ms', duration: '1190ms', rotate: '-18deg', color: '#a855f7' },
  { left: '87%', delay: '200ms', duration: '1230ms', rotate: '10deg', color: '#84cc16' },
  { left: '93%', delay: '110ms', duration: '1170ms', rotate: '-11deg', color: '#fb7185' },
];

const CommentNudgeBanner: React.FC<CommentNudgeBannerProps> = ({
  burstKey,
  onCommentClick,
  visible,
}) => {
  const [showRibbonBurst, setShowRibbonBurst] = useState(false);

  useEffect(() => {
    if (!visible) {
      setShowRibbonBurst(false);
      return;
    }

    setShowRibbonBurst(true);
    const timer = window.setTimeout(() => {
      setShowRibbonBurst(false);
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [burstKey, visible]);

  if (!visible) return null;

  return (
    <div className="border-t border-amber-200 bg-[linear-gradient(120deg,_rgba(254,243,199,0.85),_rgba(255,255,255,0.98)_38%,_rgba(224,231,255,0.92)_100%)]">
      <div className="relative overflow-hidden px-4 py-5 sm:px-6">
        {showRibbonBurst && (
          <div key={burstKey} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {ribbonPieces.map((piece, index) => (
              <span
                key={`${burstKey}-${index}`}
                className="absolute top-0 h-12 w-3 rounded-full opacity-90"
                style={{
                  animation: `tm-comment-ribbon-fall ${piece.duration} ease-out forwards`,
                  animationDelay: piece.delay,
                  backgroundColor: piece.color,
                  left: piece.left,
                  transform: `translateY(-120%) rotate(${piece.rotate})`,
                }}
              />
            ))}
          </div>
        )}

        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-white/90 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">
              <Sparkles size={14} />
              Fresh translation
            </div>
            <h3 className="mt-3 text-lg font-semibold text-gray-900 sm:text-xl">
              Tell people what you think about this translation
            </h3>
            <p className="mt-2 text-sm leading-6 text-gray-700 sm:text-base">
              While this result is still fresh, leave a quick comment. Was it useful, weird, unexpectedly good, or not
              worth using?
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onCommentClick}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gray-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-gray-800"
            >
              <MessageSquareQuote size={16} />
              Comment on this translation
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes tm-comment-ribbon-fall {
          0% {
            opacity: 0;
            transform: translateY(-130%) rotate(-18deg);
          }
          12% {
            opacity: 1;
          }
          100% {
            opacity: 0;
            transform: translateY(180px) rotate(28deg);
          }
        }
      `}</style>
    </div>
  );
};

export default CommentNudgeBanner;
