/**
 * Creem Subscriptions Reconciliation
 */

export interface UpsertRecord {
	userId?: string;
	email: string;
	subscriptionId?: string;
	customerId?: string;
	productId?: string;
	status: string;
	currentPeriodEnd?: string;
}

export interface ReconcileResult {
	scanned: number;
	upserted: number;
	skipped: number;
	failed: number;
	pages: number;
}

export interface ReconcileOptions {
	apiKey: string;
	baseUrl: string;
	upsert: (record: UpsertRecord) => Promise<unknown>;
	fetchImpl?: typeof fetch;
}

/**
 * Maps a Creem subscription object to internal UpsertRecord.
 * Returns null if email cannot be resolved.
 */
export function mapCreemSubscription(item: any): UpsertRecord | null {
	if (!item || typeof item !== 'object') {
		return null;
	}

	const rawEmail = item.metadata?.email ?? item.customer?.email;
	if (typeof rawEmail !== 'string' || !rawEmail.trim()) {
		return null;
	}
	const email = rawEmail.trim().toLowerCase();

	const userId = typeof item.metadata?.userId === 'string' ? item.metadata.userId : undefined;
	const subscriptionId = typeof item.id === 'string' ? item.id : undefined;
	const customerId = typeof item.customer?.id === 'string' ? item.customer.id : undefined;
	const productId = typeof item.product?.id === 'string' ? item.product.id : undefined;

	let currentPeriodEnd: string | undefined;
	const rawPeriodEnd = item.current_period_end_date;
	if (rawPeriodEnd instanceof Date) {
		if (!isNaN(rawPeriodEnd.getTime())) {
			currentPeriodEnd = rawPeriodEnd.toISOString();
		}
	} else if (typeof rawPeriodEnd === 'string' && rawPeriodEnd.trim()) {
		const parsed = new Date(rawPeriodEnd);
		if (!isNaN(parsed.getTime())) {
			currentPeriodEnd = parsed.toISOString();
		}
	} else if (typeof rawPeriodEnd === 'number' && !isNaN(rawPeriodEnd)) {
		const parsed = new Date(rawPeriodEnd > 1e11 ? rawPeriodEnd : rawPeriodEnd * 1000);
		if (!isNaN(parsed.getTime())) {
			currentPeriodEnd = parsed.toISOString();
		}
	}

	const rawStatus = typeof item.status === 'string' ? item.status.trim().toLowerCase() : '';
	let status = 'inactive';
	if (['active', 'trialing', 'paid', 'past_due'].includes(rawStatus)) {
		status = 'active';
	} else if (['canceled', 'expired', 'paused', 'unpaid'].includes(rawStatus)) {
		status = 'canceled';
	}

	return {
		userId,
		email,
		subscriptionId,
		customerId,
		productId,
		status,
		currentPeriodEnd,
	};
}

/**
 * Fetches all subscriptions from Creem API up to 20 pages.
 * Stops if next_page is missing or items array is empty.
 * Never leaks API key or response body in error messages.
 */
export async function fetchCreemSubscriptions(
	apiKey: string,
	baseUrl: string,
	fetchImpl: typeof fetch = fetch
): Promise<any[]> {
	const allItems: any[] = [];
	const maxPages = 20;
	let pagesFetched = 0;

	for (let page = 1; page <= maxPages; page++) {
		pagesFetched++;
		const cleanBaseUrl = baseUrl.replace(/\/+$/, '');
		const url = `${cleanBaseUrl}/v1/subscriptions/search?page_size=100&page_number=${page}`;
		const res = await fetchImpl(url, {
			method: 'GET',
			headers: {
				'x-api-key': apiKey,
			},
		});

		if (!res.ok) {
			throw new Error(`Creem API returned status ${res.status}`);
		}

		const data = (await res.json()) as any;
		const items = Array.isArray(data?.items) ? data.items : [];
		if (items.length === 0) {
			break;
		}

		allItems.push(...items);

		if (!data?.pagination?.next_page) {
			break;
		}
	}

	Object.defineProperty(allItems, 'pages', {
		value: pagesFetched,
		enumerable: false,
		configurable: true,
		writable: true,
	});
	return allItems;
}

/**
 * Reconciles Creem subscriptions into database via upsert function.
 * Single item failure does not abort the loop.
 */
export async function reconcileSubscriptions({
	apiKey,
	baseUrl,
	upsert,
	fetchImpl = fetch,
}: ReconcileOptions): Promise<ReconcileResult> {
	const items = await fetchCreemSubscriptions(apiKey, baseUrl, fetchImpl);
	const pages = typeof (items as any).pages === 'number'
		? (items as any).pages
		: (items.length > 0 ? Math.ceil(items.length / 100) : 0);

	let scanned = 0;
	let upserted = 0;
	let skipped = 0;
	let failed = 0;

	for (const item of items) {
		scanned++;
		const mapped = mapCreemSubscription(item);
		if (!mapped) {
			skipped++;
			continue;
		}

		try {
			await upsert(mapped);
			upserted++;
		} catch (err) {
			console.error('[reconcile] upsert failed for subscription', item?.id, err);
			failed++;
		}
	}

	return { scanned, upserted, skipped, failed, pages };
}
