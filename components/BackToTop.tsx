'use client';

import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

/** Distance scrolled before the control appears — below one phone screen. */
const SHOW_AFTER_PX = 600;

/**
 * Global "back to top" control. Sits above the pinned translate bar on phones
 * (bottom-28 clears its ~99px height) and in the usual corner on desktop.
 */
export default function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > SHOW_AFTER_PX);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      title="Back to top"
      className={`fixed bottom-28 right-4 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-600 shadow-lg backdrop-blur transition-all duration-200 hover:bg-slate-50 hover:text-slate-900 hover:shadow-xl lg:bottom-6 ${
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0'
      }`}
    >
      <ArrowUp size={20} aria-hidden="true" />
    </button>
  );
}
