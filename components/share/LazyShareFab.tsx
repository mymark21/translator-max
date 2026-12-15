'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

const ShareFab = dynamic(() => import('./ShareFab'), { ssr: false });

/**
 * Only mounts the floating share rail (and downloads react-share) on 2xl+
 * desktop screens (1536px+), keeping mobile & laptop payloads lightweight.
 */
export default function LazyShareFab() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 1536px)');
    const sync = () => setShow(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  if (!show) return null;
  return <ShareFab />;
}
