'use client';

import React, { useMemo, useState } from 'react';
import { Check, Gift, Link2, Share2, X } from 'lucide-react';
import { useShare } from './ShareProvider';
import { useSubscription } from '../../contexts/SubscriptionContext';
import {
  buildShareText,
  DEFAULT_SHARE_TEMPLATE,
  loadShareTemplate,
  SHARE_BONUS_PER_SHARE,
  withoutUrl,
} from '../../lib/share';

const DISMISS_KEY = 'tm:share-prompt-dismissed';

interface SharePromptProps {
  context?: string;
  className?: string;
}

/**
 * Prominent one-tap post-translation share bar with zero external bundle cost.
 * Direct social intent URLs + one-click Copy Link encourage natural backlinks
 * right at the peak satisfaction moment without ever blocking translation flow.
 */
export default function SharePrompt({ context, className = '' }: SharePromptProps) {
  const { openShare, grantShare, sharesLeft, shareUrl, shareContext } = useShare();
  const { isPro } = useSubscription();
  const [copiedLink, setCopiedLink] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  const resolvedContext = context || shareContext;
  const { shareCopy, textWithoutUrl } = useMemo(() => {
    const template = loadShareTemplate(DEFAULT_SHARE_TEMPLATE);
    const full = buildShareText(template, { context: resolvedContext, url: shareUrl });
    return {
      shareCopy: full,
      textWithoutUrl: withoutUrl(full, shareUrl),
    };
  }, [resolvedContext, shareUrl]);

  if (dismissed) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore: dismissal is a nicety, not state we depend on.
    }
  };

  const handleIntentClick = () => {
    void grantShare();
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      void grantShare();
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      openShare({ context });
    }
  };

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(textWithoutUrl);
  const encodedFull = encodeURIComponent(shareCopy);

  const networks = [
    {
      name: 'X',
      href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      cls: 'bg-slate-900 text-white hover:bg-slate-800',
    },
    {
      name: 'WhatsApp',
      href: `https://api.whatsapp.com/send?text=${encodedFull}`,
      cls: 'bg-emerald-600 text-white hover:bg-emerald-700',
    },
    {
      name: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      cls: 'bg-blue-600 text-white hover:bg-blue-700',
    },
    {
      name: 'Reddit',
      href: `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedText}`,
      cls: 'bg-orange-600 text-white hover:bg-orange-700',
    },
    {
      name: 'Telegram',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      cls: 'bg-sky-500 text-white hover:bg-sky-600',
    },
  ];

  const headline =
    !isPro && sharesLeft > 0
      ? `Helpful? Share this tool & get +${SHARE_BONUS_PER_SHARE} bonus translations/hr`
      : 'Love this translation? Share this free tool with friends';

  return (
    <div
      className={`rounded-xl border border-indigo-200/90 bg-gradient-to-r from-indigo-50/90 via-indigo-50/80 to-sky-50/80 px-3 py-2.5 shadow-sm ${className}`}
    >
      <div className="flex items-center gap-2">
        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
          <Gift size={13} />
        </span>
        <p className="min-w-0 flex-1 text-xs font-medium text-slate-800 leading-snug">
          {headline}
        </p>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss"
          className="shrink-0 rounded p-1 text-slate-400 transition-colors hover:bg-white/80 hover:text-slate-600"
        >
          <X size={13} />
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {networks.map((item) => (
          <a
            key={item.name}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleIntentClick}
            className={`inline-flex items-center rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${item.cls}`}
          >
            {item.name}
          </a>
        ))}

        <button
          type="button"
          onClick={() => void handleCopyLink()}
          className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-white px-2 py-1 text-[11px] font-semibold text-indigo-700 transition-colors hover:bg-indigo-50"
        >
          {copiedLink ? <Check size={12} className="text-emerald-600" /> : <Link2 size={12} />}
          <span>{copiedLink ? 'Link Copied!' : 'Copy Link'}</span>
        </button>

        <button
          type="button"
          onClick={() => openShare({ context })}
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white/90 px-2 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:bg-white hover:text-slate-900"
        >
          <Share2 size={11} />
          <span>More</span>
        </button>
      </div>
    </div>
  );
}
