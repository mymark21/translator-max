export function getRemaining(action: string, maxPerHour = 3): number {
  if (typeof window === 'undefined') return maxPerHour;
  const key = `rate_limit_${action}`;
  const now = Date.now();
  const oneHour = 60 * 60 * 1000;
  let timestamps: number[] = [];
  try {
    timestamps = JSON.parse(localStorage.getItem(key) || '[]');
  } catch {
    return maxPerHour;
  }
  if (!Array.isArray(timestamps)) return maxPerHour;
  const recent = timestamps.filter(ts => typeof ts === 'number' && now - ts < oneHour);
  return Math.max(0, maxPerHour - recent.length);
}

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

/** Returns timestamp of next midnight (start of tomorrow) */
function nextMidnight(): number {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  return tomorrow.getTime();
}

/** Returns "HH:MM:SS" string of next midnight reset */
export function getResetTimeString(): string {
  const d = new Date(nextMidnight());
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

/** Check if user can perform action within daily quota (resets at midnight) */
export function canSubmitDaily(action: string, maxPerDay: number): boolean {
  if (typeof window === 'undefined') return true;
  const key = `rate_limit_daily_${action}`;
  const now = Date.now();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  let timestamps: number[] = [];
  try {
    timestamps = JSON.parse(localStorage.getItem(key) || '[]');
  } catch {}
  timestamps = timestamps.filter(ts => ts >= startOfDay.getTime() && ts <= now);
  return timestamps.length < maxPerDay;
}

/** Record a daily-limited action */
export function recordSubmitDaily(action: string) {
  if (typeof window === 'undefined') return;
  const key = `rate_limit_daily_${action}`;
  const now = Date.now();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  let timestamps: number[] = [];
  try {
    timestamps = JSON.parse(localStorage.getItem(key) || '[]');
  } catch {}
  // Keep only today's records + new one
  timestamps = timestamps.filter(ts => ts >= startOfDay.getTime());
  timestamps.push(now);
  localStorage.setItem(key, JSON.stringify(timestamps));
}
