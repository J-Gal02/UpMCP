import 'dotenv/config';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { UpClient } from './upClient.js';
import { startWebhookServer } from './webhookServer.js';

const UP_TOKEN = process.env.UP_TOKEN ?? '';
if (!UP_TOKEN) {
	console.error('Missing UP_TOKEN in environment');
	process.exit(1);
}

const client = new UpClient({ personalAccessToken: UP_TOKEN });

const mcp = new McpServer({ name: 'up-mcp', version: '0.1.0' }, { capabilities: { tools: {} } });

mcp.tool('up_ping', 'Ping the Up API', async () => {
	const res = await client.ping();
	return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
});

mcp.tool(
	'up_accounts_list',
	'List accounts',
	{
		pageSize: z.number().int().optional(),
		after: z.string().optional(),
		before: z.string().optional(),
	},
	async (args) => {
		const res = await client.listAccounts(args);
		return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
	}
);

mcp.tool(
	'up_accounts_get',
	'Get account by id',
	{ accountId: z.string() },
	async ({ accountId }) => {
		const res = await client.getAccount(accountId);
		return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
	}
);

mcp.tool(
	'up_transactions_list',
	'List transactions (optionally by account). Dates should be in YYYY-MM-DD format (e.g., "2025-08-07") and will be converted to RFC 3339 automatically.',
	{
		pageSize: z.number().int().optional(),
		category: z.string().optional(),
		tag: z.string().optional(),
		status: z.string().optional(),
		since: z.string().optional().describe('Start date in YYYY-MM-DD format (e.g., "2025-08-07")'),
		until: z.string().optional().describe('End date in YYYY-MM-DD format (e.g., "2025-08-07")'),
		accountId: z.string().optional(),
		after: z.string().optional(),
		before: z.string().optional(),
	},
	async (args) => {
		const res = await client.listTransactions(args);
		return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
	}
);

mcp.tool(
	'up_transactions_get',
	'Get transaction by id',
	{ transactionId: z.string() },
	async ({ transactionId }) => {
		const res = await client.getTransaction(transactionId);
		return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
	}
);

mcp.tool('up_tags_list', 'List tags', async () => {
	const res = await client.listTags();
	return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
});

mcp.tool(
	'up_tags_add_to_transaction',
	'Add tags to a transaction',
	{ transactionId: z.string(), tags: z.array(z.string()) },
	async ({ transactionId, tags }) => {
		const res = await client.addTagsToTransaction(transactionId, tags);
		return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
	}
);

mcp.tool(
	'up_tags_remove_from_transaction',
	'Remove tags from a transaction',
	{ transactionId: z.string(), tags: z.array(z.string()) },
	async ({ transactionId, tags }) => {
		const res = await client.removeTagsFromTransaction(transactionId, tags);
		return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
	}
);

mcp.tool('up_categories_list', 'List categories', async () => {
	const res = await client.listCategories();
	return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
});

mcp.tool(
	'up_transactions_categorize',
	'Categorize a transaction (pass null to clear)',
	{ transactionId: z.string(), categoryId: z.string().nullable().optional() },
	async ({ transactionId, categoryId }) => {
		const res = await client.categorizeTransaction(transactionId, categoryId ?? null);
		return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
	}
);

mcp.tool('up_attachments_list', 'List attachments', async () => {
	const res = await client.listAttachments();
	return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
});

mcp.tool(
	'up_attachments_get',
	'Get attachment by id',
	{ attachmentId: z.string() },
	async ({ attachmentId }) => {
		const res = await client.getAttachment(attachmentId);
		return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
	}
);

mcp.tool(
	'up_webhooks_list',
	'List webhooks',
	{ pageSize: z.number().int().optional() },
	async (args) => {
		const res = await client.listWebhooks(args);
		return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
	}
);

mcp.tool(
	'up_webhooks_create',
	'Create webhook. Returns webhook and secretKey. Store secretKey securely.',
	{ url: z.string(), description: z.string().optional() },
	async ({ url, description }) => {
		const res = await client.createWebhook(url, description);
		return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
	}
);

mcp.tool(
	'up_webhooks_get',
	'Get webhook by id',
	{ webhookId: z.string() },
	async ({ webhookId }) => {
		const res = await client.getWebhook(webhookId);
		return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
	}
);

mcp.tool(
	'up_webhooks_delete',
	'Delete webhook by id',
	{ webhookId: z.string() },
	async ({ webhookId }) => {
		const res = await client.deleteWebhook(webhookId);
		return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
	}
);

mcp.tool(
	'up_webhooks_ping',
	'Send ping to webhook',
	{ webhookId: z.string() },
	async ({ webhookId }) => {
		const res = await client.pingWebhook(webhookId);
		return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
	}
);

mcp.tool(
	'up_webhooks_logs',
	'List webhook logs',
	{ webhookId: z.string(), pageSize: z.number().int().optional(), after: z.string().optional(), before: z.string().optional() },
	async ({ webhookId, ...rest }) => {
		const res = await client.listWebhookLogs(webhookId, rest as any);
		return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
	}
);

mcp.tool(
	'up_webhooks_start_local_receiver',
	'Start a local HTTP server to receive Up webhooks with signature validation. Provide secretKey from creation response.',
	{ secretKey: z.string(), port: z.number().int().optional(), path: z.string().optional() },
	async ({ secretKey, port, path }) => {
		startWebhookServer({ secretKey, port, path, onEvent: (e) => console.log('[up-webhook] event', JSON.stringify(e)) });
		return { content: [{ type: 'text', text: JSON.stringify({ ok: true }, null, 2) }] };
	}
);

const transport = new StdioServerTransport();
await mcp.connect(transport); 