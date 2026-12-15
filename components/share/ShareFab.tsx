'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FacebookLegacyIcon,
  FacebookShareButton,
  PinterestLegacyIcon,
  PinterestShareButton,
  TelegramLegacyIcon,
  TelegramShareButton,
  WhatsappLegacyIcon,
  WhatsappShareButton,
  XLegacyIcon,
  XShareButton,
} from 'react-share';
import { useShare } from './ShareProvider';
import { useSubscription } from '../../contexts/SubscriptionContext';
import {
  buildShareText,
  DEFAULT_SHARE_TEMPLATE,
  loadShareTemplate,
  SHARE_BONUS_PER_SHARE,
  withoutUrl,
} from '../../lib/share';

const ICON_SIZE = 40;
const PIN_MEDIA = 'https://www.translatormax.com/android-chrome-512x512.png';
/** Hold this long before the rail starts following the pointer. */
const HOLD_MS = 250;

/**
 * Share rail pinned to the right edge: square brand tiles stacked flush
 * against the viewport, so a share is one tap with no dialog. The small
 * "More" tile opens the full sheet (copy editing, email, native share).
 *
 * Press and hold to drag the rail up or down — it floats over the content, so
 * a visitor needs a way to move it out of the way.
 */
export default function ShareFab() {
  const { openShare, grantShare, sharesLeft, shareUrl, shareContext } = useShare();
  const { isPro } = useSubscription();
  const [message, setMessage] = useState(DEFAULT_SHARE_TEMPLATE);
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{
    startY: number;
    startOffset: number;
    timer: number | null;
    active: boolean;
    moved: boolean;
  } | null>(null);
  const suppressClick = useRef(false);

  useEffect(() => {
    setMessage(buildShareText(loadShareTemplate(), { context: shareContext, url: shareUrl }));
  }, [shareContext, shareUrl]);

  const networkText = useMemo(() => withoutUrl(message, shareUrl), [message, shareUrl]);
  const handleShared = () => {
    void grantShare();
  };

  const offsetRef = useRef(0);
  const gesture = useRef<{ startY: number; startOffset: number; active: boolean; moved: boolean; timer: number | null }>({
    startY: 0,
    startOffset: 0,
    active: false,
    moved: false,
    timer: null,
  });

  const applyOffset = (value: number) => {
    const limit = window.innerHeight * 0.35;
    const clamped = Math.max(-limit, Math.min(limit, value));
    offsetRef.current = clamped;
    setOffset(clamped);
  };

  const stopDrag = () => {
    const g = gesture.current;
    if (g.timer) window.clearTimeout(g.timer);
    // A drag must not also fire a share on the tile underneath.
    if (g.active && g.moved) {
      // Keep the flag until that drag's click arrives (the browser fires it
      // right after pointerup); the timeout is only a safety net.
      suppressClick.current = true;
      window.setTimeout(() => {
        suppressClick.current = false;
      }, 400);
    }
    gesture.current = { startY: 0, startOffset: 0, active: false, moved: false, timer: null };
    setDragging(false);
    window.removeEventListener('pointermove', onWindowMove);
    window.removeEventListener('pointerup', stopDrag);
    window.removeEventListener('pointercancel', stopDrag);
  };

  const onWindowMove = (event: PointerEvent) => {
    const g = gesture.current;
    if (!g.active) {
      // Moving before the hold finishes still means "drag", not a scroll:
      // the rail's touch-action is none, so scrolling was never an option.
      if (Math.abs(event.clientY - g.startY) > 6) {
        g.active = true;
        setDragging(true);
      } else {
        return;
      }
    }
    g.moved = true;
    applyOffset(g.startOffset + (event.clientY - g.startY));
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    // Start from a clean gesture so repeat drags behave like the first one.
    const g = gesture.current;
    if (g.timer) window.clearTimeout(g.timer);

    gesture.current = {
      startY: event.clientY,
      startOffset: offsetRef.current,
      active: false,
      moved: false,
      timer: window.setTimeout(() => {
        gesture.current.active = true;
        setDragging(true);
      }, HOLD_MS),
    };

    // Window listeners keep the drag alive even when the pointer leaves the rail.
    window.addEventListener('pointermove', onWindowMove);
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);
  };

  return (
    <div
      onPointerDown={onPointerDown}
      onClickCapture={(event) => {
        if (suppressClick.current) {
          suppressClick.current = false;
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      style={{
        transform: `translateY(calc(-50% + ${offset}px))`,
        touchAction: 'none',
      }}
      className={`fixed right-0 top-[46%] z-40 hidden min-[1920px]:flex select-none flex-col items-end gap-[2px] opacity-80 transition-opacity duration-200 hover:opacity-100 ${
        dragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Same width as the tiles, so nothing juts out past the rail. */}
      <span className="w-10 rounded-l-md bg-white/80 py-1 text-center text-[9px] leading-tight text-slate-700 shadow backdrop-blur">
        <span className="block font-semibold">Share</span>
        {!isPro && sharesLeft > 0 && (
          <span className="block whitespace-nowrap text-[8px] font-bold tracking-tighter text-blue-600">
            +{SHARE_BONUS_PER_SHARE} bonus
          </span>
        )}
      </span>

      <div className="flex flex-col gap-[2px] overflow-hidden rounded-l-md shadow-lg">
        <XShareButton
          url={shareUrl}
          text={networkText}
          onClick={handleShared}
          aria-label="Share on X"
          htmlTitle="Share on X"
        >
          <XLegacyIcon size={ICON_SIZE} round={false} borderRadius={0} />
        </XShareButton>

        <FacebookShareButton
          url={shareUrl}
          onClick={handleShared}
          aria-label="Share on Facebook"
          htmlTitle="Share on Facebook"
        >
          <FacebookLegacyIcon size={ICON_SIZE} round={false} borderRadius={0} />
        </FacebookShareButton>

        <WhatsappShareButton
          url={shareUrl}
          message={networkText}
          onClick={handleShared}
          aria-label="Share on WhatsApp"
          htmlTitle="Share on WhatsApp"
        >
          <WhatsappLegacyIcon size={ICON_SIZE} round={false} borderRadius={0} />
        </WhatsappShareButton>

        <TelegramShareButton
          url={shareUrl}
          text={networkText}
          onClick={handleShared}
          aria-label="Share on Telegram"
          htmlTitle="Share on Telegram"
        >
          <TelegramLegacyIcon size={ICON_SIZE} round={false} borderRadius={0} />
        </TelegramShareButton>

        <PinterestShareButton
          url={shareUrl}
          media={PIN_MEDIA}
          description={networkText}
          onClick={handleShared}
          aria-label="Share on Pinterest"
          htmlTitle="Share on Pinterest"
        >
          <PinterestLegacyIcon size={ICON_SIZE} round={false} borderRadius={0} />
        </PinterestShareButton>

        <button
          type="button"
          onClick={() => openShare({})}
          aria-label="More share options"
          className="bg-white/80 py-1.5 text-center text-[9px] font-bold leading-none text-blue-600 backdrop-blur transition-colors hover:text-blue-700"
        >
          More
        </button>
      </div>
    </div>
  );
}
