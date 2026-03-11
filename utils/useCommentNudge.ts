'use client';

import { useState } from 'react';

export function scrollToCommentSection() {
  if (typeof window === 'undefined') return;

  const commentSection = document.getElementById('comment-section');
  commentSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  window.setTimeout(() => {
    const input = document.querySelector<HTMLTextAreaElement>('[data-comment-input="true"]');
    input?.focus();
  }, 450);
}

export function useCommentNudge({
  enabled,
}: {
  enabled: boolean;
}) {
  const [isVisible, setIsVisible] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  const hideCommentNudge = () => {
    setIsVisible(false);
  };

  const maybeShowCommentNudge = () => {
    if (!enabled || typeof window === 'undefined') return;

    setBurstKey((current) => current + 1);
    setIsVisible(true);
  };

  return {
    burstKey,
    hideCommentNudge,
    isCommentNudgeVisible: isVisible,
    maybeShowCommentNudge,
  };
}
