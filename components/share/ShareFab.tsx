'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Share2 } from 'lucide-react';
import {
  FacebookLegacyIcon,
  FacebookShareButton,
  WhatsappLegacyIcon,
  WhatsappShareButton,
  XLegacyIcon,
  XShareButton,
} from 'react-share';
import { useShare } from './ShareProvider';
import {
  buildShareText,
  DEFAULT_SHARE_TEMPLATE,
  loadShareTemplate,
  SHARE_BONUS_PER_SHARE,
  SHARE_SITE_URL,
  withoutSiteUrl,
} from '../../lib/share';

const ICON_SIZE = 28;

/**
 * Global share entry, pinned to the right edge so it is reachable from every
 * page without taking a slot in the navigation bar.
 *
 * Phones get one tap: the compact tab opens the full sheet (editable copy,
 * five networks). On a pointer device the tab expands on hover into the three
 * networks people actually post to, so a share is one click with no dialog —
 * brand colours appear only in that expanded state, never as a permanent
 * stripe of logos down the page.
 */
export default function ShareFab() {
  const { openShare, grantShare } = useShare();
  const [message, setMessage] = useState(DEFAULT_SHARE_TEMPLATE);

  useEffect(() => {
    setMessage(buildShareText(loadShareTemplate(), {}));
  }, []);

  const networkText = useMemo(() => withoutSiteUrl(message), [message]);
  const handleShared = () => {
    void grantShare();
  };

  return (
    <div className="group fixed right-0 top-1/2 z-40 -translate-y-1/2">
      {/* Pointer devices: slide-out strip with the three busiest networks. */}
      <div className="pointer-events-none absolute right-full top-1/2 hidden -translate-y-1/2 translate-x-2 flex-col items-center gap-2 rounded-l-xl border border-r-0 border-slate-200 bg-white/95 p-2 opacity-0 shadow-lg backdrop-blur transition-all duration-200 group-hover:pointer-events-auto group-hover:translate-x-0 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:translate-x-0 group-focus-within:opacity-100 sm:flex">
        <XShareButton url={SHARE_SITE_URL} text={networkText} onClick={handleShared} aria-label="Share on X">
          <XLegacyIcon size={ICON_SIZE} round />
        </XShareButton>
        <WhatsappShareButton url={SHARE_SITE_URL} message={networkText} onClick={handleShared} aria-label="Share on WhatsApp">
          <WhatsappLegacyIcon size={ICON_SIZE} round />
        </WhatsappShareButton>
        <FacebookShareButton url={SHARE_SITE_URL} onClick={handleShared} aria-label="Share on Facebook">
          <FacebookLegacyIcon size={ICON_SIZE} round />
        </FacebookShareButton>
        <span className="text-[10px] font-semibold leading-none text-blue-600">
          +{SHARE_BONUS_PER_SHARE}
        </span>
      </div>

      <button
        type="button"
        onClick={() => openShare({})}
        aria-label={`Share Translator Max and get ${SHARE_BONUS_PER_SHARE} more translations`}
        title={`Share and get ${SHARE_BONUS_PER_SHARE} more translations this hour`}
        className="flex flex-col items-center gap-1.5 rounded-l-xl border border-r-0 border-slate-200 bg-white/95 px-2 py-3 text-slate-600 shadow-lg backdrop-blur transition-colors duration-200 hover:bg-blue-600 hover:text-white hover:shadow-xl"
      >
        <Share2 size={18} aria-hidden="true" />
        <span
          className="text-[11px] font-semibold uppercase leading-none tracking-wide"
          style={{ writingMode: 'vertical-rl' }}
        >
          Share
        </span>
        <span className="rounded bg-blue-50 px-1 py-0.5 text-[10px] font-bold leading-none text-blue-600 group-hover:bg-white/20 group-hover:text-white">
          +{SHARE_BONUS_PER_SHARE}
        </span>
      </button>
    </div>
  );
}
