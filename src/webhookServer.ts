import express, { Request, Response } from 'express';
import bodyParser from 'body-parser';
import crypto from 'crypto';

function safeCompareHex(aHex: string, bHex: string): boolean {
	try {
		const a = Buffer.from(aHex, 'hex');
		const b = Buffer.from(bHex, 'hex');
		if (a.length !== b.length) return false;
		return crypto.timingSafeEqual(a, b);
	} catch {
		return false;
	}
}

export type WebhookServerOptions = {
	secretKey: string;
	port?: number;
	path?: string;
	onEvent?: (event: unknown) => void;
};

export function startWebhookServer(options: WebhookServerOptions) {
	const app = express();
	const port = options.port ?? parseInt(process.env.WEBHOOK_PORT ?? '8787', 10);
	const path = options.path ?? (process.env.WEBHOOK_PATH ?? '/webhook');

	app.get('/health', (_req: Request, res: Response) => {
		res.status(200).json({ ok: true });
	});

	app.post(
		path,
		bodyParser.raw({ type: '*/*' }),
		(req: Request, res: Response) => {
			const receivedSignature = (req.header('X-Up-Authenticity-Signature') ?? '').trim();
			if (!receivedSignature) {
				return res.status(400).json({ ok: false, error: 'Missing X-Up-Authenticity-Signature' });
			}

			const rawBody = (req.body as Buffer) ?? Buffer.from('');
			const computed = crypto.createHmac('sha256', options.secretKey).update(rawBody).digest('hex');

			if (!safeCompareHex(receivedSignature, computed)) {
				return res.status(401).json({ ok: false, error: 'Invalid signature' });
			}

			let parsed: unknown = null;
			try {
				parsed = JSON.parse(rawBody.toString('utf8'));
			} catch {
				// ignore parse errors; still return 200 to avoid retries if signature is valid
			}

			try {
				options.onEvent?.(parsed);
			} catch {
				// swallow handler errors; response should be fast per Up docs
			}

			res.status(200).json({ ok: true });
		}
	);

	app.listen(port, () => {
		console.log(`[up-webhook] listening on port ${port} path ${path}`);
	});
} 