'use client';

import dynamic from 'next/dynamic';

const CommentSection = dynamic(() => import('./CommentSection'), {
  ssr: false,
});

export default function LazyCommentSection() {
  return <CommentSection />;
}
