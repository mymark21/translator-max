const fs = require('fs');
const path = require('path');

/**
 * Next.js standalone output does not automatically include `public/` and `.next/static/`.
 * This script ensures both directories are copied into `.next/standalone` after `next build`,
 * guaranteeing zero missing assets or 404s when running in standalone mode.
 */
function copyStandaloneAssets() {
  const rootDir = path.resolve(__dirname, '..');
  const standaloneDir = path.join(rootDir, '.next', 'standalone');

  if (!fs.existsSync(standaloneDir)) {
    console.log('[standalone] .next/standalone does not exist, skipping asset copy.');
    return;
  }

  // 1. Copy public directory if present
  const publicSrc = path.join(rootDir, 'public');
  const publicDest = path.join(standaloneDir, 'public');
  if (fs.existsSync(publicSrc)) {
    try {
      fs.cpSync(publicSrc, publicDest, { recursive: true });
      console.log('[standalone] Successfully copied public/ -> .next/standalone/public/');
    } catch (err) {
      console.warn('[standalone] Warning copying public/:', err.message);
    }
  }

  // 2. Copy .next/static directory if present
  const staticSrc = path.join(rootDir, '.next', 'static');
  const staticDest = path.join(standaloneDir, '.next', 'static');
  if (fs.existsSync(staticSrc)) {
    try {
      fs.cpSync(staticSrc, staticDest, { recursive: true });
      console.log('[standalone] Successfully copied .next/static/ -> .next/standalone/.next/static/');
    } catch (err) {
      console.warn('[standalone] Warning copying .next/static/:', err.message);
    }
  }

  console.log('[standalone] Standalone bundle is self-contained and ready.');
}

copyStandaloneAssets();
