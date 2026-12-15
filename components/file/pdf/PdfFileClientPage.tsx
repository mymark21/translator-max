'use client';

import React from 'react';
import FileWorkspace from '../FileWorkspace';
import PdfWorkspaceContent from './PdfWorkspaceContent';

export interface PdfFileClientPageProps {
  title: string;
  description: string;
}

export default function PdfFileClientPage({ title, description }: PdfFileClientPageProps) {
  return (
    <FileWorkspace format="pdf" title={title} description={description}>
      <PdfWorkspaceContent />
    </FileWorkspace>
  );
}
