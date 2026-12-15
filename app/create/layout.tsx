import type { ReactNode } from 'react';
export { metadata } from './metadata';

export default function CreateLayout({ children }: { children: ReactNode }) {
  return children;
}
