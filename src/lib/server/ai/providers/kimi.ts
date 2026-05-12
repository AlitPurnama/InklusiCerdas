import { env } from '$env/dynamic/private';
import type { ScreeningDraftPayload } from '$lib/screening/types';
import {
	AiConfigurationError,
	AiProviderError,
	RATE_LIMIT_MESSAGE,
	buildPrompt,
	parseJsonObjectResponse,
	truncateLogText,
	type AiAnalysisResponse,
	type AnalyzeOptions,
	type ProviderErrorDetails
} from '../shared';

const PROVIDER = 'kimi';
const MODEL = 'moonshot-v1-8k';
const MAX_RETRIES = 2;
const REQUEST_TIMEOUT_MS = 45000;
const MAX_RETRY_DELAY_MS = 5000;

export async function analyzeScreeningWithKimi(
	payload: ScreeningDraftPayload,
	options: AnalyzeOptions = {}
): Promise<AiAnalysisResponse> {
	const startedAt = Date.now();

	if (!env.KIMI_API_KEY) {
		logFailed(options, {
			durationMs: Date.now() - startedAt,
			providerErrorType: 'configuration',
			providerErrorMessage: 'KIMI_API_KEY missing'
		});
		throw new AiConfigurationError('KIMI_API_KEY belum dikonfigurasi');
	}

	if (payload.summary.overall.observed < 1) {
		throw new AiProviderError('Data observasi belum cukup untuk dianalisis');
	}

	const prompt = buildPrompt(payload);

	for (let attempt = 1; attempt <= MAX_RETRIES + 1; attempt += 1) {
		logStart(options, attempt);

		const controller = new AbortController();
		const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
		let failureLogged = false;

		try {
			const response = await fetch('https://api.moonshot.ai/v1/chat/completions', {
				method: 'POST',
				headers: {
					Authorization: `Bearer ${env.KIMI_API_KEY}`,
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					model: MODEL,
					messages: [
						{
							role: 'system',
							content:
								'Anda membantu guru SLB membuat ringkasan screening awal. Jangan memberi diagnosis medis/psikologis.'
						},
						{ role: 'user', content: prompt }
					],
					temperature: 0.15,
					max_tokens: 1800
				}),
				signal: controller.signal
			});
			clearTimeout(timeout);

			if (!response.ok) {
				const retryAfter = parseRetryAfter(response.headers.get('retry-after'));
				const providerError = await readProviderError(response);

				if (response.status === 429) {
					logRateLimited(options, {
						attempt,
						status: response.status,
						retryAfter,
						durationMs: Date.now() - startedAt,
						providerError
					});
				}

				if (shouldRetryStatus(response.status) && attempt <= MAX_RETRIES) {
					const delayMs = getRetryDelayMs(attempt, retryAfter);
					logRetry(options, {
						attempt,
						status: response.status,
						retryAfter,
						delayMs,
						durationMs: Date.now() - startedAt,
						providerError
					});
					await sleep(delayMs);
					continue;
				}

				logFailed(options, {
					attempt,
					status: response.status,
					retryAfter,
					durationMs: Date.now() - startedAt,
					providerError
				});
				failureLogged = true;
				throw new AiProviderError(
					response.status === 429
						? RATE_LIMIT_MESSAGE
						: `Kimi API gagal dengan status ${response.status}`
				);
			}

			const data = (await response.json()) as {
				choices?: Array<{ message?: { content?: string } }>;
			};
			const content = data.choices?.[0]?.message?.content;
			if (!content) throw new AiProviderError('Kimi API tidak mengembalikan konten');

			const result = parseJsonObjectResponse(content);
			console.info('ai.analysis.request.success', {
				provider: PROVIDER,
				model: MODEL,
				screeningId: options.screeningId,
				attempt,
				status: response.status,
				durationMs: Date.now() - startedAt
			});
			return result;
		} catch (error) {
			clearTimeout(timeout);

			if (error instanceof AiProviderError) {
				if (!failureLogged) {
					logFailed(options, {
						attempt,
						durationMs: Date.now() - startedAt,
						providerErrorType: error.name,
						providerErrorMessage: error.message
					});
				}
				throw error;
			}

			const providerError = {
				type: error instanceof Error ? error.name : 'unknown',
				message: error instanceof Error ? error.message : 'Unknown network error'
			};
			const isTimeout = error instanceof Error && error.name === 'AbortError';
			const canRetry = isTimeout || isNetworkError(error);

			if (canRetry && attempt <= MAX_RETRIES) {
				const delayMs = getRetryDelayMs(attempt);
				logRetry(options, {
					attempt,
					delayMs,
					durationMs: Date.now() - startedAt,
					providerError
				});
				await sleep(delayMs);
				continue;
			}

			logFailed(options, {
				attempt,
				durationMs: Date.now() - startedAt,
				providerError
			});
			throw new AiProviderError(
				isTimeout ? 'Request AI melewati batas waktu' : providerError.message
			);
		}
	}

	throw new AiProviderError('Gagal memproses analisis AI');
}

async function readProviderError(response: Response): Promise<ProviderErrorDetails> {
	const fallback = {
		type: 'http_error',
		message: `HTTP ${response.status}`
	};
	const text = await response.text().catch(() => '');
	if (!text) return fallback;

	try {
		const body = JSON.parse(text) as {
			error?: { type?: unknown; message?: unknown };
			type?: unknown;
			message?: unknown;
		};
		return {
			type: asLogString(body.error?.type ?? body.type, fallback.type),
			message: asLogString(body.error?.message ?? body.message, fallback.message)
		};
	} catch {
		return {
			type: fallback.type,
			message: truncateLogText(text) ?? fallback.message
		};
	}
}

function shouldRetryStatus(status: number) {
	return status === 429 || status === 408 || status === 409 || status >= 500;
}

function parseRetryAfter(value: string | null) {
	if (!value) return undefined;
	const seconds = Number(value);
	if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
	const dateMs = Date.parse(value);
	if (Number.isNaN(dateMs)) return undefined;
	return Math.max(0, dateMs - Date.now());
}

function getRetryDelayMs(attempt: number, retryAfterMs?: number) {
	if (retryAfterMs !== undefined) return Math.min(retryAfterMs, MAX_RETRY_DELAY_MS);
	const baseDelayMs = 700 * 2 ** (attempt - 1);
	const jitterMs = Math.floor(Math.random() * 350);
	return Math.min(baseDelayMs + jitterMs, MAX_RETRY_DELAY_MS);
}

function isNetworkError(error: unknown) {
	return error instanceof TypeError || (error instanceof Error && error.name === 'FetchError');
}

function sleep(delayMs: number) {
	return new Promise((resolve) => setTimeout(resolve, delayMs));
}

function logStart(options: AnalyzeOptions, attempt: number) {
	console.info('ai.analysis.request.start', {
		provider: PROVIDER,
		model: MODEL,
		screeningId: options.screeningId,
		attempt
	});
}

function logRetry(
	options: AnalyzeOptions,
	metadata: {
		attempt: number;
		status?: number;
		retryAfter?: number;
		delayMs: number;
		durationMs: number;
		providerError?: ProviderErrorDetails;
	}
) {
	console.warn('ai.analysis.request.retry', {
		provider: PROVIDER,
		model: MODEL,
		screeningId: options.screeningId,
		attempt: metadata.attempt,
		status: metadata.status,
		retryAfter: metadata.retryAfter,
		delayMs: metadata.delayMs,
		durationMs: metadata.durationMs,
		providerErrorType: metadata.providerError?.type,
		providerErrorMessage: truncateLogText(metadata.providerError?.message)
	});
}

function logRateLimited(
	options: AnalyzeOptions,
	metadata: {
		attempt: number;
		status: number;
		retryAfter?: number;
		durationMs: number;
		providerError?: ProviderErrorDetails;
	}
) {
	console.warn('ai.analysis.request.rate_limited', {
		provider: PROVIDER,
		model: MODEL,
		screeningId: options.screeningId,
		attempt: metadata.attempt,
		status: metadata.status,
		retryAfter: metadata.retryAfter,
		durationMs: metadata.durationMs,
		providerErrorType: metadata.providerError?.type,
		providerErrorMessage: truncateLogText(metadata.providerError?.message)
	});
}

function logFailed(
	options: AnalyzeOptions,
	metadata: {
		attempt?: number;
		status?: number;
		retryAfter?: number;
		durationMs: number;
		providerError?: ProviderErrorDetails;
		providerErrorType?: string;
		providerErrorMessage?: string;
	}
) {
	console.error('ai.analysis.request.failed', {
		provider: PROVIDER,
		model: MODEL,
		screeningId: options.screeningId,
		attempt: metadata.attempt,
		status: metadata.status,
		retryAfter: metadata.retryAfter,
		durationMs: metadata.durationMs,
		providerErrorType: metadata.providerError?.type ?? metadata.providerErrorType,
		providerErrorMessage: truncateLogText(
			metadata.providerError?.message ?? metadata.providerErrorMessage
		)
	});
}

function asLogString(value: unknown, fallback: string) {
	return typeof value === 'string' && value.trim()
		? (truncateLogText(value) ?? fallback)
		: fallback;
}
