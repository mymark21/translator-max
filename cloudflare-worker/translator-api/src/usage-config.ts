/**
 * Quota and usage limits configuration.
 * 必须与仓库 lib/proPlan.ts 保持一致。
 *
 * 限流窗口按档位不同：
 * - verified：滚动 1 小时次数上限（另有月度字符上限）
 * - pro：没有小时上限，只有一个宽松的滚动 24 小时次数上限，
 *   真正的天花板是月度字符额度，这样长时间连续工作不会被打断。
 */

export const USAGE_LIMITS = {
	verified: { perHour: 60, perDay: null, monthlyChars: 1_000_000 },
	pro: { perHour: null, perDay: 3_000, monthlyChars: 4_000_000 },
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

export const DAY_MS = 86_400_000;

export interface RateWindow {
	kind: 'hour' | 'day';
	windowMs: number;
	limit: number;
	reason: 'HOURLY_LIMIT' | 'DAILY_LIMIT';
}

/**
 * 当前档位生效的次数窗口：pro 走 24 小时窗口，其余走 1 小时窗口。
 */
export function rateWindow(tier: UsageTier): RateWindow {
	const limits = USAGE_LIMITS[tier];
	if (limits.perDay !== null) {
		return { kind: 'day', windowMs: DAY_MS, limit: limits.perDay, reason: 'DAILY_LIMIT' };
	}
	return {
		kind: 'hour',
		windowMs: HOUR_MS,
		limit: limits.perHour ?? 0,
		reason: 'HOURLY_LIMIT',
	};
}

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
