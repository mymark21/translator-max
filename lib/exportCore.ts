export type ExportFormat = 'txt' | 'md' | 'pdf';

export const DEFAULT_FORMAT_ORDER: ExportFormat[] = ['txt', 'md', 'pdf'];

/**
 * Reorders export formats so that the specified input format comes first,
 * followed by the remaining formats in DEFAULT_FORMAT_ORDER.
 * Returns a new array. When input is null/undefined or invalid, returns a copy of DEFAULT_FORMAT_ORDER.
 */
export function orderExportFormats(input: ExportFormat | null | undefined): ExportFormat[] {
  if (!input || !DEFAULT_FORMAT_ORDER.includes(input)) {
    return [...DEFAULT_FORMAT_ORDER];
  }
  return [input, ...DEFAULT_FORMAT_ORDER.filter((fmt) => fmt !== input)];
}

/**
 * Cheap, synchronous name/MIME check used to route a file to the PDF path
 * before any heavier work. Extension `.pdf` or `application/pdf` MIME types.
 */
export function isPdfFile(file: File | undefined | null): boolean {
  if (!file) {
    return false;
  }
  const name = (file.name || '').toLowerCase();
  if (name.endsWith('.pdf')) {
    return true;
  }
  const mime = (file.type || '').toLowerCase();
  return mime === 'application/pdf' || mime.startsWith('application/pdf');
}
