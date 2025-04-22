export function canSubmit(action: string, maxPerHour = 3): boolean {
  if (typeof window === 'undefined') return true;
  const key = `rate_limit_${action}`;
  const now = Date.now();
  const oneHour = 60 * 60 * 1000;
  let timestamps: number[] = [];
  try {
    timestamps = JSON.parse(localStorage.getItem(key) || '[]');
  } catch {}
  timestamps = timestamps.filter(ts => now - ts < oneHour);
  if (timestamps.length >= maxPerHour) return false;
  return true;
}

export function recordSubmit(action: string) {
  if (typeof window === 'undefined') return;
  const key = `rate_limit_${action}`;
  const now = Date.now();
  let timestamps: number[] = [];
  try {
    timestamps = JSON.parse(localStorage.getItem(key) || '[]');
  } catch {}
  timestamps.push(now);
  localStorage.setItem(key, JSON.stringify(timestamps));
} 