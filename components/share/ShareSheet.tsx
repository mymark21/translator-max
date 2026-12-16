'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  EmailLegacyIcon,
  EmailShareButton,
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
import { useSubscription } from '../../contexts/SubscriptionContext';
import {
  buildShareText,
  loadShareTemplate,
  saveShareTemplate,
  SHARE_BONUS_HOURLY_CAP,
  SHARE_BONUS_PER_SHARE,
  withoutUrl,
} from '../../lib/share';

interface ShareSheetProps {
  open: boolean;
  context?: string;
  bonus: number;
  /** Credited shares left today; 0 means the daily cap is used up. */
  sharesLeft: number;
  /** Absolute URL of the page this sheet is sharing. */
  url: string;
  /** Copy to use when the visitor has not saved their own. */
  defaultTemplate: string;
  onClose: () => void;
  /** Persist the share and resolve with the hour's total bonus credits. */
  onShared: () => Promise<number>;
}

const ICON_SIZE = 36;

export default function ShareSheet({
  open,
  context,
  bonus,
  sharesLeft,
  url,
  defaultTemplate,
  onClose,
  onShared,
}: ShareSheetProps) {
  // Pro is metered per rolling day, so hourly share credits do not apply to it;
  // the sheet then simply offers the networks.
  const { isPro } = useSubscription();
  const [template, setTemplate] = useState('');
  // null = not shared yet in this sheet; a number is what we just credited.
  const [earned, setEarned] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [granting, setGranting] = useState(false);

  // Re-seed the copy each time the sheet opens so the translator name of the
  // page the visitor is on shows up, without clobbering their saved wording.
  useEffect(() => {
    if (open) {
      setTemplate(buildShareText(loadShareTemplate(defaultTemplate), { context, url }));
      setEarned(null);
      setCopied(false);
    }
  }, [open, context, url, defaultTemplate]);

  const message = useMemo(
    () => buildShareText(template || loadShareTemplate(defaultTemplate), { context, url }),
    [template, context, url, defaultTemplate]
  );
  // The buttons append the link themselves, so their text omits it.
  const networkText = useMemo(() => withoutUrl(message, url), [message, url]);

  const handleEdit = (value: string) => {
    setTemplate(value);
    // Keep the link as a placeholder in what we persist, so the next page
    // someone shares from still gets its own URL.
    saveShareTemplate(url && value.includes(url) ? value.split(url).join('{{url}}') : value);
  };

  const handleShared = async () => {
    if (granting) return;
    if (isPro) {
      // Nothing to credit — record the share without touching the quota.
      void onShared();
      return;
    }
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
      await navigator.share({ text: message, url });
      await handleShared();
    } catch {
      // User dismissed the OS sheet — nothing to record.
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Share Translator Max"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto overflow-x-hidden rounded-2xl bg-white p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Share2 size={18} className="text-indigo-600" />
              {isPro
                ? 'Share Translator Max'
                : `Share & get ${SHARE_BONUS_PER_SHARE} more translations`}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {isPro
                ? 'Send someone a translator they can use without signing up.'
                : `Free users can earn up to ${SHARE_BONUS_HOURLY_CAP} extra translations per hour.` +
                  (bonus > 0 ? ` You already have +${bonus} this hour.` : '')}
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
          className="mt-1 w-full resize-none rounded-lg border border-slate-200 p-2.5 text-sm text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />

        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <XShareButton url={url} text={networkText} onClick={handleShared}>
            <XLegacyIcon size={ICON_SIZE} round />
          </XShareButton>
          <FacebookShareButton url={url} onClick={handleShared}>
            <FacebookLegacyIcon size={ICON_SIZE} round />
          </FacebookShareButton>
          <WhatsappShareButton url={url} message={networkText} onClick={handleShared}>
            <WhatsappLegacyIcon size={ICON_SIZE} round />
          </WhatsappShareButton>
          <TelegramShareButton url={url} text={networkText} onClick={handleShared}>
            <TelegramLegacyIcon size={ICON_SIZE} round />
          </TelegramShareButton>
          <RedditShareButton url={url} shareTitle={networkText} onClick={handleShared}>
            <RedditLegacyIcon size={ICON_SIZE} round />
          </RedditShareButton>
          {/* Email opens the mail client itself, so the credit rides on beforeOnClick. */}
          <EmailShareButton
            url={url}
            subject="Translator Max"
            body={message}
            beforeOnClick={handleShared}
            aria-label="Share by email"
            htmlTitle="Share by email"
          >
            <EmailLegacyIcon size={ICON_SIZE} round />
          </EmailShareButton>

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

        {!isPro &&
          earned !== null &&
          (earned > 0 ? (
            <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-green-50 px-3 py-2 text-xs font-medium text-green-700">
              <Sparkles size={14} />
              +{earned} translations added for this hour. Keep translating.
            </p>
          ) : (
            <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
              <Sparkles size={14} />
              {sharesLeft === 0
                ? 'That is all three share bonuses for today — come back tomorrow.'
                : 'Thanks for sharing — you have already earned this hour’s bonus.'}
            </p>
          ))}
      </div>
    </div>
  );
}
