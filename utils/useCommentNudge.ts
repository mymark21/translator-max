'use client';

export function scrollToCommentSection() {
  if (typeof window === 'undefined') return;

  const commentSection = document.getElementById('comment-section');
  commentSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  window.setTimeout(() => {
    const input = document.querySelector<HTMLTextAreaElement>('[data-comment-input="true"]');
    input?.focus();
  }, 450);
}
