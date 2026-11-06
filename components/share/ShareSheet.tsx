'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  FacebookLegacyIcon,
  FacebookShareButton,
  RedditLegacyIcon,
  RedditShareButton,
  TelegramLegacyIcon,
  TelegramShareButton,
  WhatsappLegacyIcon,
  WhatsappShareButton,
  XLegacyIcon,
  XShareButton,
} from 'react-share';
import { Check, Copy, Link2, Share2, Sparkles, X } from 'lucide-react';
import {
  buildShareText,
  loadShareTemplate,
  saveShareTemplate,
  SHARE_BONUS_HOURLY_CAP,
  SHARE_BONUS_PER_SHARE,
  SHARE_SITE_URL,
  withoutSiteUrl,
} from '../../lib/share';

interface ShareSheetProps {
  open: boolean;
  context?: string;
  bonus: number;
  onClose: () => void;
  /** Persist the share and resolve with the hour's total bonus credits. */
  onShared: () => Promise<number>;
}

const ICON_SIZE = 36;

export default function ShareSheet({ open, context, bonus, onClose, onShared }: ShareSheetProps) {
  const [template, setTemplate] = useState('');
  // null = not shared yet in this sheet; a number is what we just credited.
  const [earned, setEarned] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [granting, setGranting] = useState(false);

  // Re-seed the copy each time the sheet opens so the translator name of the
  // page the visitor is on shows up, without clobbering their saved wording.
  useEffect(() => {
    if (open) {
      setTemplate(buildShareText(loadShareTemplate(), { context }));
      setEarned(null);
      setCopied(false);
    }
  }, [open, context]);

  const message = useMemo(
    () => buildShareText(template || loadShareTemplate(), { context }),
    [template, context]
  );
  // The buttons append the link themselves, so their text omits it.
  const networkText = useMemo(() => withoutSiteUrl(message), [message]);

  const handleEdit = (value: string) => {
    setTemplate(value);
    saveShareTemplate(value);
  };

  const handleShared = async () => {
    if (granting) return;
    setGranting(true);
    try {
      const before = bonus;
      const total = await onShared();
      // The hourly cap may already be reached, so report what was actually
      // credited rather than the headline amount.
      setEarned(Math.max(0, total - before));
    } finally {
      setGranting(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
      await handleShared();
    } catch {
      // Clipboard blocked: still count the intent once the visitor shares.
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator === 'undefined' || !navigator.share) return;
    try {
      await navigator.share({ text: message, url: SHARE_SITE_URL });
      await handleShared();
    } catch {
      // User dismissed the OS sheet — nothing to record.
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-900/40 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Share Translator Max"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Share2 size={18} className="text-blue-600" />
              Share &amp; get {SHARE_BONUS_PER_SHARE} more translations
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Free users can earn up to {SHARE_BONUS_HOURLY_CAP} extra translations per hour.
              {bonus > 0 ? ` You already have +${bonus} this hour.` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <X size={18} />
          </button>
        </div>

        <label className="block text-xs font-medium text-slate-600" htmlFor="share-copy">
          Your message (edit it however you like)
        </label>
        <textarea
          id="share-copy"
          value={template}
          onChange={(event) => handleEdit(event.target.value)}
          rows={3}
          className="mt-1 w-full resize-none rounded-lg border border-slate-200 p-2.5 text-sm text-slate-800 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
        />

        <div className="mt-3 flex items-center gap-2.5">
          <XShareButton url={SHARE_SITE_URL} text={networkText} onClick={handleShared}>
            <XLegacyIcon size={ICON_SIZE} round />
          </XShareButton>
          <FacebookShareButton url={SHARE_SITE_URL} onClick={handleShared}>
            <FacebookLegacyIcon size={ICON_SIZE} round />
          </FacebookShareButton>
          <WhatsappShareButton url={SHARE_SITE_URL} message={networkText} onClick={handleShared}>
            <WhatsappLegacyIcon size={ICON_SIZE} round />
          </WhatsappShareButton>
          <TelegramShareButton url={SHARE_SITE_URL} text={networkText} onClick={handleShared}>
            <TelegramLegacyIcon size={ICON_SIZE} round />
          </TelegramShareButton>
          <RedditShareButton url={SHARE_SITE_URL} shareTitle={networkText} onClick={handleShared}>
            <RedditLegacyIcon size={ICON_SIZE} round />
          </RedditShareButton>

          <button
            type="button"
            onClick={handleCopy}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
          >
            {copied ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
            {copied ? 'Copied' : 'Copy'}
          </button>

          {typeof navigator !== 'undefined' && 'share' in navigator && (
            <button
              type="button"
              onClick={handleNativeShare}
              aria-label="More sharing options"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
            >
              <Link2 size={14} />
              More
            </button>
          )}
        </div>

        {earned !== null &&
          (earned > 0 ? (
            <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-green-50 px-3 py-2 text-xs font-medium text-green-700">
              <Sparkles size={14} />
              +{earned} translations added for this hour. Keep translating.
            </p>
          ) : (
            <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
              <Sparkles size={14} />
              Thanks for sharing — you have already earned this hour&apos;s bonus.
            </p>
          ))}
      </div>
    </div>
  );
}
