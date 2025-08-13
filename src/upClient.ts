import axios, { AxiosInstance } from 'axios';

export type UpClientOptions = {
	baseURL?: string;
	personalAccessToken: string;
};

// Helper function to convert date strings to RFC 3339 format
function toRFC3339(dateString: string): string {
	const date = new Date(dateString);
	// If it's just a date (no time), add time to make it start of day
	if (dateString.length === 10) {
		date.setHours(0, 0, 0, 0);
	}
	return date.toISOString();
}

export class UpClient {
	private http: AxiosInstance;

	constructor(options: UpClientOptions) {
		this.http = axios.create({
			baseURL: options.baseURL ?? 'https://api.up.com.au/api/v1',
			headers: {
				Authorization: `Bearer ${options.personalAccessToken}`,
				Accept: 'application/json',
			},
		});
	}

	async ping(): Promise<{ meta: unknown }> {
		const { data } = await this.http.get('/util/ping');
		return data;
	}

	async listAccounts(params?: { pageSize?: number; after?: string; before?: string }) {
		const { data } = await this.http.get('/accounts', {
			params: {
				'page[size]': params?.pageSize,
				'page[after]': params?.after,
				'page[before]': params?.before,
			},
		});
		return data;
	}

	async getAccount(accountId: string) {
		const { data } = await this.http.get(`/accounts/${accountId}`);
		return data;
	}

	async listTransactions(params?: { pageSize?: number; category?: string; tag?: string; status?: string; since?: string; until?: string; accountId?: string; after?: string; before?: string }) {
		const path = params?.accountId ? `/accounts/${params.accountId}/transactions` : '/transactions';
		
		// Build query parameters according to Up API spec
		const queryParams: Record<string, any> = {};
		
		// Pagination
		if (params?.pageSize) queryParams['page[size]'] = params.pageSize;
		if (params?.after) queryParams['page[after]'] = params.after;
		if (params?.before) queryParams['page[before]'] = params.before;
		
		// Filters
		if (params?.status) queryParams['filter[status]'] = params.status;
		if (params?.since) queryParams['filter[since]'] = toRFC3339(params.since);
		if (params?.until) queryParams['filter[until]'] = toRFC3339(params.until);
		if (params?.category) queryParams['filter[category]'] = params.category;
		if (params?.tag) queryParams['filter[tag]'] = params.tag;

		const { data } = await this.http.get(path, { params: queryParams });
		return data;
	}

	async getTransaction(transactionId: string) {
		const { data } = await this.http.get(`/transactions/${transactionId}`);
		return data;
	}

	async listTags() {
		const { data } = await this.http.get('/tags');
		return data;
	}

	async addTagsToTransaction(transactionId: string, tags: string[]) {
		const { data } = await this.http.post(`/transactions/${transactionId}/relationships/tags`, {
			data: tags.map((tag) => ({ type: 'tags', id: tag })),
		});
		return data;
	}

	async removeTagsFromTransaction(transactionId: string, tags: string[]) {
		const { data } = await this.http.delete(`/transactions/${transactionId}/relationships/tags`, {
			data: {
				data: tags.map((tag) => ({ type: 'tags', id: tag })),
			},
		});
		return data;
	}

	async listCategories() {
		const { data } = await this.http.get('/categories');
		return data;
	}

	async categorizeTransaction(transactionId: string, categoryId: string | null) {
		const payload = categoryId
			? { data: { type: 'categories', id: categoryId } }
			: { data: null };
		const { data } = await this.http.patch(`/transactions/${transactionId}/relationships/category`, payload);
		return data;
	}

	async listAttachments() {
		const { data } = await this.http.get('/attachments');
		return data;
	}

	async getAttachment(attachmentId: string) {
		const { data } = await this.http.get(`/attachments/${attachmentId}`);
		return data;
	}

	async listWebhooks(params?: { pageSize?: number }) {
		const { data } = await this.http.get('/webhooks', {
			params: { 'page[size]': params?.pageSize },
		});
		return data;
	}

	async createWebhook(url: string, description?: string) {
		const { data } = await this.http.post('/webhooks', {
			data: {
				type: 'webhooks',
				attributes: { url, description },
			},
		});
		return data;
	}

	async getWebhook(webhookId: string) {
		const { data } = await this.http.get(`/webhooks/${webhookId}`);
		return data;
	}

	async deleteWebhook(webhookId: string) {
		const { data } = await this.http.delete(`/webhooks/${webhookId}`);
		return data;
	}

	async pingWebhook(webhookId: string) {
		const { data } = await this.http.post(`/webhooks/${webhookId}/ping`);
		return data;
	}

	async listWebhookLogs(webhookId: string, params?: { pageSize?: number; after?: string; before?: string }) {
		const { data } = await this.http.get(`/webhooks/${webhookId}/logs`, {
			params: {
				'page[size]': params?.pageSize,
				'page[after]': params?.after,
				'page[before]': params?.before,
			},
		});
		return data;
	}
} 