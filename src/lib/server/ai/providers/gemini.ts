import { env } from '$env/dynamic/private';
import { ApiError, GoogleGenAI, Type } from '@google/genai';
import {
	buildScreeningAiInput
} from '$lib/server/ai/build-screening-ai-input';
import { interpretScreeningInput } from '$lib/server/ai/agents/screening-interpreter';
import { recommendKnowledge } from '$lib/server/ai/agents/knowledge-recommender';
import {
	buildReportWriterInput,
	buildReportWriterPrompt
} from '$lib/server/ai/agents/report-writer';
import { buildScreeningContext } from '$lib/server/ai/knowledge/build-screening-context';
import type { ScreeningKnowledgeArea } from '$lib/server/ai/knowledge/screening-reference';
import type { ScreeningDraftPayload } from '$lib/screening/types';
import {
	AiConfigurationError,
	AiProviderError,
	RATE_LIMIT_MESSAGE,
	truncateLogText,
	validateAiResponse,
	type AiAnalysisResponse,
	type AnalyzeOptions
} from '../shared';

const PROVIDER = 'gemini';
const DEFAULT_MODEL = 'gemini-2.5-flash';
const MAX_RETRIES = 2;
const REQUEST_TIMEOUT_MS = 45000;
const MAX_RETRY_DELAY_MS = 5000;
const MAX_OUTPUT_TOKENS = 4096;

type SafeRequestMetadata = {
	estimatedInputChars: number;
	estimatedInputCharsBefore: number;
	estimatedInputCharsAfter: number;
	sectionCount: number;
	selectedKnowledgeAreas: ScreeningKnowledgeArea[];
	selectedPages: string[];
	sourceTitle: string;
	rawRecommendationCount: number;
};

export async function analyzeScreeningWithGemini(
	payload: ScreeningDraftPayload,
	options: AnalyzeOptions = {}
): Promise<AiAnalysisResponse> {
	const startedAt = Date.now();
	const model = env.GEMINI_MODEL || DEFAULT_MODEL;

	if (!env.GEMINI_API_KEY) {
		logFailed(payload, options, {
			model,
			durationMs: Date.now() - startedAt,
			providerErrorType: 'configuration',
			providerErrorMessage: 'GEMINI_API_KEY missing'
		});
		throw new AiConfigurationError('GEMINI_API_KEY belum dikonfigurasi');
	}

	if (payload.summary.overall.observed < 1) {
		throw new AiProviderError('Data observasi belum cukup untuk dianalisis');
	}

	const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
	const aiInput = buildScreeningAiInput(payload);
	const legacyKnowledgeContext = buildScreeningContext({
		indicatedCategories: payload.indicatedCategories,
		sections: payload.sections
	});
	const interpreterResult = interpretScreeningInput(aiInput);
	const recommendedKnowledge = recommendKnowledge(interpreterResult);
	const reportWriterInput = buildReportWriterInput(interpreterResult, recommendedKnowledge);
	const prompt = buildReportWriterPrompt(reportWriterInput);
	const estimatedInputCharsBefore = JSON.stringify({
		aiInput,
		knowledgeContext: legacyKnowledgeContext
	}).length;
	const estimatedInputCharsAfter = prompt.length;
	const requestMetadata: SafeRequestMetadata = {
		estimatedInputChars: estimatedInputCharsAfter,
		estimatedInputCharsBefore,
		estimatedInputCharsAfter,
		sectionCount: aiInput.sections.length,
		selectedKnowledgeAreas: recommendedKnowledge.selectedAreas,
		selectedPages: recommendedKnowledge.sourcePages,
		sourceTitle: legacyKnowledgeContext.source.title,
		rawRecommendationCount: legacyKnowledgeContext.rawRecommendationCount
	};

	console.info('ai.analysis.input.sanitized', {
		provider: PROVIDER,
		model,
		screeningId: options.screeningId,
		sectionCount: requestMetadata.sectionCount,
		estimatedInputChars: requestMetadata.estimatedInputChars,
		estimatedInputCharsBefore,
		estimatedInputCharsAfter,
		...getSafeCounts(payload)
	});
	console.info('ai.agent.interpreter.done', {
		provider: PROVIDER,
		model,
		screeningId: options.screeningId,
		primaryAreas: interpreterResult.primaryAreas,
		supportingAreas: interpreterResult.supportingAreas,
		confidenceHint: interpreterResult.confidenceHint,
		sectionCount: requestMetadata.sectionCount,
		...getSafeCounts(payload)
	});
	console.info('ai.agent.knowledge_recommender.done', {
		provider: PROVIDER,
		model,
		screeningId: options.screeningId,
		selectedAreas: recommendedKnowledge.selectedAreas,
		sourcePages: recommendedKnowledge.sourcePages,
		teacherStrategyCount: recommendedKnowledge.teacherStrategies.length,
		homeSuggestionCount: recommendedKnowledge.homeSuggestions.length,
		followUpCount: recommendedKnowledge.followUp.length,
		avoidRuleCount: recommendedKnowledge.avoidRules.length
	});
	console.info('ai.analysis.token_budget.compacted', {
		provider: PROVIDER,
		model,
		screeningId: options.screeningId,
		estimatedInputCharsBefore,
		estimatedInputCharsAfter,
		sectionCount: requestMetadata.sectionCount,
		selectedAreas: recommendedKnowledge.selectedAreas,
		...getSafeCounts(payload)
	});
	console.info('ai.analysis.knowledge.context_built', {
		provider: PROVIDER,
		model,
		screeningId: options.screeningId,
		selectedKnowledgeAreas: requestMetadata.selectedKnowledgeAreas,
		selectedAreas: requestMetadata.selectedKnowledgeAreas,
		selectedPages: requestMetadata.selectedPages,
		sourceTitle: requestMetadata.sourceTitle,
		rawRecommendationCount: requestMetadata.rawRecommendationCount,
		fallbackUsed: legacyKnowledgeContext.fallbackUsed,
		recommendationCount: recommendedKnowledge.selectedAreas.length
	});
	console.info('ai.agent.report_writer.start', {
		provider: PROVIDER,
		model,
		screeningId: options.screeningId,
		estimatedInputCharsBefore,
		estimatedInputCharsAfter,
		selectedAreas: recommendedKnowledge.selectedAreas,
		sectionCount: requestMetadata.sectionCount,
		...getSafeCounts(payload)
	});

	for (let attempt = 1; attempt <= MAX_RETRIES + 1; attempt += 1) {
		let responseForDebug: unknown;
		logStart(payload, options, { model, attempt, ...requestMetadata });

		try {
			const response = await withTimeout(
				ai.models.generateContent({
					model,
					contents: prompt,
					config: {
							responseMimeType: 'application/json',
							responseSchema: analysisResponseSchema,
							temperature: 0.15,
							maxOutputTokens: MAX_OUTPUT_TOKENS
						}
					}),
				REQUEST_TIMEOUT_MS
			);
			responseForDebug = response;

			logResponseShape(response, payload, options, { model, attempt });
			const parsed = parseStructuredGeminiOutput(response);
			const result = validateAiResponse(parsed);

			console.info('ai.analysis.gemini.request.success', {
				provider: PROVIDER,
				model,
				screeningId: options.screeningId,
				attempt,
				durationMs: Date.now() - startedAt,
				...requestMetadata,
				...getSafeCounts(payload)
			});
			console.info('ai.agent.report_writer.success', {
				provider: PROVIDER,
				model,
				screeningId: options.screeningId,
				attempt,
				durationMs: Date.now() - startedAt,
				estimatedInputCharsBefore,
				estimatedInputCharsAfter,
				selectedAreas: recommendedKnowledge.selectedAreas,
				...getSafeCounts(payload)
			});
			return result;
		} catch (error) {
			if (error instanceof SyntaxError) {
				logInvalidJson(responseForDebug, payload, options, {
					model,
					attempt,
					durationMs: Date.now() - startedAt
				});
				logFailed(payload, options, {
					model,
					attempt,
					status: 'response_received_parse_failed',
					phase: 'parse_response',
					durationMs: Date.now() - startedAt,
					providerErrorType: 'invalid_json',
					providerErrorMessage: 'Invalid structured output JSON',
					...requestMetadata
				});
				throw new AiProviderError(
					'Layanan AI mengembalikan format yang belum valid. Coba ulangi analisis.'
				);
			}

			if (error instanceof AiProviderError) {
				logFailed(payload, options, {
					model,
					attempt,
					phase: 'validate_response',
					durationMs: Date.now() - startedAt,
					providerErrorType: error.name,
					providerErrorMessage: error.message,
					...requestMetadata
				});
				throw new AiProviderError(error.message);
			}

			const status = getStatus(error);
			const providerMessage = getProviderMessage(error);

			if (status === 429) {
				logRateLimited(payload, options, {
					model,
					attempt,
					status,
					durationMs: Date.now() - startedAt,
					providerErrorMessage: providerMessage
				});
			}

			if (shouldRetry(error) && attempt <= MAX_RETRIES) {
				const delayMs = getRetryDelayMs(attempt);
				console.warn('ai.analysis.gemini.request.retry', {
					provider: PROVIDER,
					model,
					screeningId: options.screeningId,
					attempt,
					status,
					delayMs,
					durationMs: Date.now() - startedAt,
					providerErrorType: getProviderErrorType(error),
					providerErrorMessage: truncateLogText(providerMessage),
					...requestMetadata,
					...getSafeCounts(payload)
				});
				await sleep(delayMs);
				continue;
			}

			logFailed(payload, options, {
				model,
				attempt,
				status,
				phase: 'request',
				durationMs: Date.now() - startedAt,
				providerErrorType: getProviderErrorType(error),
				providerErrorMessage: providerMessage,
				...requestMetadata
			});

			if (status === 429) throw new AiProviderError(RATE_LIMIT_MESSAGE);
			if (isTimeoutError(error)) throw new AiProviderError('Request AI melewati batas waktu');
			if (status === 400 || status === 401 || status === 403 || status === 404) {
				throw new AiProviderError(`Gemini API gagal dengan status ${status}`);
			}
			throw new AiProviderError('Provider Gemini sedang tidak tersedia');
		}
	}

	throw new AiProviderError('Gagal memproses analisis AI');
}

export function parseStructuredGeminiOutput(response: unknown): unknown {
	if (hasAnalysisShape(response)) return response;

	const responseText = getGeminiResponseText(response);
	if (!responseText) throw new SyntaxError('Gemini response has no text content');

	return JSON.parse(extractJsonFromText(responseText)) as unknown;
}

export function extractJsonFromText(text: string) {
	const trimmed = text.trim().replace(/^\uFEFF/, '');
	const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
	if (fenced?.[1]) return extractJsonFromText(fenced[1]);

	const start = trimmed.indexOf('{');
	if (start < 0) throw new SyntaxError('No JSON object found in Gemini response');

	let depth = 0;
	let inString = false;
	let escaping = false;

	for (let index = start; index < trimmed.length; index += 1) {
		const char = trimmed[index];

		if (escaping) {
			escaping = false;
			continue;
		}

		if (char === '\\') {
			escaping = inString;
			continue;
		}

		if (char === '"') {
			inString = !inString;
			continue;
		}

		if (inString) continue;

		if (char === '{') depth += 1;
		if (char === '}') depth -= 1;

		if (depth === 0) return trimmed.slice(start, index + 1);
	}

	throw new SyntaxError('Incomplete JSON object in Gemini response');
}

export function sanitizeProviderPreview(text: string, payload?: ScreeningDraftPayload) {
	let sanitized = text.replace(/\s+/g, ' ').trim();
	const student = payload?.student;
	const sensitiveValues = student
		? [
				student.name,
				student.registrationNumber,
				student.address,
				student.birthDate,
				student.birthPlace,
				student.guardianName
			]
		: [];

	for (const value of sensitiveValues) {
		const trimmed = value?.trim();
		if (!trimmed) continue;
		sanitized = sanitized.replace(new RegExp(escapeRegExp(trimmed), 'gi'), '[REDACTED]');
	}

	return sanitized.slice(0, 300);
}

const stringArraySchema = {
	type: Type.ARRAY,
	items: { type: Type.STRING },
	maxItems: 5
};

const analysisResponseSchema = {
	type: Type.OBJECT,
	properties: {
		analysis: {
			type: Type.OBJECT,
			properties: {
				disclaimer: { type: Type.STRING },
				kecenderunganAwal: { type: Type.STRING },
				kategoriPerhatian: stringArraySchema,
				levelKeyakinan: { type: Type.STRING, enum: ['Rendah', 'Sedang', 'Tinggi'] },
				areaPerhatian: stringArraySchema,
				indikatorMenonjol: stringArraySchema,
				rekomendasiPembelajaran: {
					type: Type.OBJECT,
					properties: {
						pendekatanKomunikasi: stringArraySchema,
						metodeBelajar: stringArraySchema,
						strukturPembelajaran: stringArraySchema,
						pendampingan: stringArraySchema,
						lingkunganBelajar: stringArraySchema,
						contohAktivitas: stringArraySchema,
						catatanKhusus: { type: Type.STRING }
					},
					required: [
						'pendekatanKomunikasi',
						'metodeBelajar',
						'strukturPembelajaran',
						'pendampingan',
						'lingkunganBelajar',
						'contohAktivitas',
						'catatanKhusus'
					],
					propertyOrdering: [
						'pendekatanKomunikasi',
						'metodeBelajar',
						'strukturPembelajaran',
						'pendampingan',
						'lingkunganBelajar',
						'contohAktivitas',
						'catatanKhusus'
					]
				},
				rekomendasiAsesmenLanjutan: stringArraySchema,
				saranPenempatanAwal: { type: Type.STRING }
			},
			required: [
				'disclaimer',
				'kecenderunganAwal',
				'kategoriPerhatian',
				'levelKeyakinan',
				'areaPerhatian',
				'indikatorMenonjol',
				'rekomendasiPembelajaran',
				'rekomendasiAsesmenLanjutan',
				'saranPenempatanAwal'
			],
			propertyOrdering: [
				'disclaimer',
				'kecenderunganAwal',
				'kategoriPerhatian',
				'levelKeyakinan',
				'areaPerhatian',
				'indikatorMenonjol',
				'rekomendasiPembelajaran',
				'rekomendasiAsesmenLanjutan',
				'saranPenempatanAwal'
			]
		},
		parentSummary: {
			type: Type.OBJECT,
			properties: {
				disclaimer: { type: Type.STRING },
				kesimpulanSederhana: { type: Type.STRING },
				saranDiRumah: stringArraySchema,
				kalimatDukungan: { type: Type.STRING }
			},
			required: ['disclaimer', 'kesimpulanSederhana', 'saranDiRumah', 'kalimatDukungan'],
			propertyOrdering: ['disclaimer', 'kesimpulanSederhana', 'saranDiRumah', 'kalimatDukungan']
		}
	},
	required: ['analysis', 'parentSummary'],
	propertyOrdering: ['analysis', 'parentSummary']
};

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number) {
	let timeout: ReturnType<typeof setTimeout> | undefined;
	try {
		return await Promise.race([
			promise,
			new Promise<never>((_, reject) => {
				timeout = setTimeout(() => reject(new Error('Gemini request timeout')), timeoutMs);
			})
		]);
	} finally {
		if (timeout) clearTimeout(timeout);
	}
}

function getGeminiResponseText(response: unknown) {
	if (typeof response === 'string') return response;
	if (!isRecord(response)) return undefined;

	const text = response.text;
	if (typeof text === 'string') return text;

	const candidates = Array.isArray(response.candidates) ? response.candidates : [];
	const partTexts = candidates.flatMap((candidate) => {
		if (!isRecord(candidate)) return [];
		const content = candidate.content;
		if (!isRecord(content) || !Array.isArray(content.parts)) return [];
		return content.parts
			.map((part) => (isRecord(part) && typeof part.text === 'string' ? part.text : undefined))
			.filter((partText): partText is string => Boolean(partText));
	});

	return partTexts.length ? partTexts.join('\n') : undefined;
}

function hasAnalysisShape(value: unknown) {
	return isRecord(value) && isRecord(value.analysis) && isRecord(value.parentSummary);
}

function getResponseDebugMetadata(response: unknown) {
	const responseText = getGeminiResponseText(response);
	const trimmedText = responseText?.trim();
	const responseRecord = isRecord(response) ? response : undefined;
	const candidates = Array.isArray(responseRecord?.candidates) ? responseRecord.candidates : [];
	const firstCandidate = candidates.find(isRecord);
	const promptFeedback = isRecord(responseRecord?.promptFeedback)
		? responseRecord.promptFeedback
		: undefined;
	const firstSafetyRatings = Array.isArray(firstCandidate?.safetyRatings)
		? firstCandidate.safetyRatings
		: [];
	const promptSafetyRatings = Array.isArray(promptFeedback?.safetyRatings)
		? promptFeedback.safetyRatings
		: [];

	return {
		responseTextType: typeof responseText,
		responseTextLength: responseText?.length ?? 0,
		startsWithJson: Boolean(trimmedText?.startsWith('{')),
		startsWithFence: Boolean(trimmedText?.startsWith('```')),
		hasCandidates: candidates.length > 0,
		candidatesCount: candidates.length,
		finishReason:
			typeof firstCandidate?.finishReason === 'string' ? firstCandidate.finishReason : undefined,
		blockReason:
			typeof promptFeedback?.blockReason === 'string' ? promptFeedback.blockReason : undefined,
		safetyRatingsCount: firstSafetyRatings.length + promptSafetyRatings.length
	};
}

function logResponseShape(
	response: unknown,
	payload: ScreeningDraftPayload,
	options: AnalyzeOptions,
	metadata: { model: string; attempt: number }
) {
	console.info('ai.analysis.gemini.response.shape', {
		provider: PROVIDER,
		model: metadata.model,
		screeningId: options.screeningId,
		attempt: metadata.attempt,
		...getResponseDebugMetadata(response),
		...getSafeCounts(payload)
	});
}

function logInvalidJson(
	response: unknown,
	payload: ScreeningDraftPayload,
	options: AnalyzeOptions,
	metadata: { model: string; attempt: number; durationMs: number }
) {
	console.warn('ai.analysis.gemini.invalid_json', {
		provider: PROVIDER,
		model: metadata.model,
		screeningId: options.screeningId,
		attempt: metadata.attempt,
		durationMs: metadata.durationMs,
		phase: 'parse_response',
		...getResponseDebugMetadata(response),
		...getSafeCounts(payload)
	});
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return Boolean(value && typeof value === 'object');
}

function escapeRegExp(value: string) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function shouldRetry(error: unknown) {
	if (isTimeoutError(error) || error instanceof TypeError) return true;
	const status = getStatus(error);
	return status === 429 || status === 408 || status === 409 || Boolean(status && status >= 500);
}

function getStatus(error: unknown) {
	return error instanceof ApiError ? error.status : undefined;
}

function getRetryDelayMs(attempt: number) {
	const baseDelayMs = 700 * 2 ** (attempt - 1);
	const jitterMs = Math.floor(Math.random() * 350);
	return Math.min(baseDelayMs + jitterMs, MAX_RETRY_DELAY_MS);
}

function isTimeoutError(error: unknown) {
	return error instanceof Error && error.message === 'Gemini request timeout';
}

function sleep(delayMs: number) {
	return new Promise((resolve) => setTimeout(resolve, delayMs));
}

function getProviderErrorType(error: unknown) {
	if (error instanceof ApiError) return 'api_error';
	if (isTimeoutError(error)) return 'timeout';
	return error instanceof Error ? error.name : 'unknown';
}

function getProviderMessage(error: unknown) {
	return error instanceof Error ? error.message : 'Unknown Gemini error';
}

function getSafeCounts(payload: ScreeningDraftPayload) {
	return {
		observed: payload.summary.overall.observed,
		yes: payload.summary.overall.yes,
		no: payload.summary.overall.no,
		unobserved: payload.summary.overall.unobserved
	};
}

function logStart(
	payload: ScreeningDraftPayload,
	options: AnalyzeOptions,
	metadata: { model: string; attempt: number } & SafeRequestMetadata
) {
	console.info('ai.analysis.gemini.request.start', {
		provider: PROVIDER,
		model: metadata.model,
		screeningId: options.screeningId,
		attempt: metadata.attempt,
		estimatedInputChars: metadata.estimatedInputChars,
		sectionCount: metadata.sectionCount,
		selectedKnowledgeAreas: metadata.selectedKnowledgeAreas,
		...getSafeCounts(payload)
	});
}

function logRateLimited(
	payload: ScreeningDraftPayload,
	options: AnalyzeOptions,
	metadata: {
		model: string;
		attempt: number;
		status: number;
		durationMs: number;
		providerErrorMessage: string;
	}
) {
	console.warn('ai.analysis.gemini.request.rate_limited', {
		provider: PROVIDER,
		model: metadata.model,
		screeningId: options.screeningId,
		attempt: metadata.attempt,
		status: metadata.status,
		durationMs: metadata.durationMs,
		providerErrorMessage: truncateLogText(metadata.providerErrorMessage),
		...getSafeCounts(payload)
	});
}

function logFailed(
	payload: ScreeningDraftPayload,
	options: AnalyzeOptions,
	metadata: {
		model: string;
		attempt?: number;
		status?: number | string;
		phase?: string;
		durationMs: number;
		providerErrorType?: string;
		providerErrorMessage?: string;
	} & Partial<SafeRequestMetadata>
) {
	console.error('ai.analysis.gemini.request.failed', {
		provider: PROVIDER,
		model: metadata.model,
		screeningId: options.screeningId,
		attempt: metadata.attempt,
		status: metadata.status,
		phase: metadata.phase,
		durationMs: metadata.durationMs,
		estimatedInputChars: metadata.estimatedInputChars,
		sectionCount: metadata.sectionCount,
		selectedKnowledgeAreas: metadata.selectedKnowledgeAreas,
		providerErrorType: metadata.providerErrorType,
		providerErrorMessage: truncateLogText(metadata.providerErrorMessage),
		...getSafeCounts(payload)
	});
}
