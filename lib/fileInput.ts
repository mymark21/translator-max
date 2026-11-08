// Shared file intake for the translator. Keeps the picker, drag-drop
// and clipboard-file flows consistent across generator and translator surfaces.

// File extensions we treat as plain-text source material.
export const SUPPORTED_FILE_EXTENSIONS = ['.txt', '.md', '.markdown'] as const;

// Hard file size cap (10 MB) for plain-text intake before reading into memory.
export const MAX_TEXT_BYTES = 10 * 1024 * 1024;

// Guard constant aligning a single file with the text limit. Note:
// extraction does NOT hard-truncate here — files are read in full so the
// existing over-limit prompts take over, and the counter always reports
// the true count. This is exported for reference only.
export const MAX_FILE_CHARS = 12000;

/**
 * True when a file can be read as source material. A file is supported if its
 * extension is in the allow-list, the browser reports a text/* MIME type, or
 * the file has no extension at all (in which case extraction reads it as text
 * and rejects it if that turns out to be empty/unreadable).
 */
export function isSupportedFile(file: File | undefined | null): boolean {
  if (!file) {
    return false;
  }
  const name = (file.name || '').toLowerCase();
  const hasExtension = name.includes('.');
  if (hasExtension) {
    const ext = '.' + name.split('.').pop()!;
    if ((SUPPORTED_FILE_EXTENSIONS as readonly string[]).includes(ext)) {
      return true;
    }
  }
  const mime = (file.type || '').toLowerCase();
  if (mime.startsWith('text/')) {
    return true;
  }
  // No extension: fall back to reading it as text (validated at extraction).
  return !hasExtension;
}

/**
 * Reads a file's full text content. Rejects (throws) when the file yields no
 * readable non-whitespace text.
 */
export async function extractTextFromFile(file: File): Promise<string> {
  if (file.size > MAX_TEXT_BYTES) {
    throw new Error('oversized_file');
  }
  const text = await file.text();
  if (!text || !text.trim()) {
    throw new Error('empty_file');
  }
  return text;
}
