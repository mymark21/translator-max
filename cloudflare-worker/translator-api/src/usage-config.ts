/**
 * Quota and usage limits configuration.
 * 必须与仓库 lib/proPlan.ts 保持一致。
 */

export const USAGE_LIMITS = {
	verified: { perHour: 30, monthlyChars: 1_000_000 },
	pro: { perHour: 120, monthlyChars: 4_000_000 },
} as const;

export type UsageTier = keyof typeof USAGE_LIMITS;

/**
 * 把任意 tier 字符串收敛成 'verified' | 'pro'（未知 tier 按 verified 处理，不要报错）
 */
export function resolveTier(tier?: string | null): UsageTier {
	if (tier === 'pro') {
		return 'pro';
	}
	return 'verified';
}

export const HOUR_MS = 3_600_000;

/**
 * 计算给定时间戳所在 UTC 月的起始毫秒时间戳（UTC 1日 00:00:00.000）
 */
export function startOfMonthUTC(now: number): number {
	const d = new Date(now);
	return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1, 0, 0, 0, 0);
}

/**
 * 计算给定时间戳所在 UTC 月的下个月起始毫秒时间戳（UTC 下月1日 00:00:00.000）
 */
export function nextMonthStartUTC(now: number): number {
	const d = new Date(now);
	return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1, 0, 0, 0, 0);
}
