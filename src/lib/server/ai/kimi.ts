import { env } from '$env/dynamic/private';
import type { ScreeningDraftPayload } from '$lib/screening/types';
import { analyzeScreeningWithGemini } from './providers/gemini';
import { analyzeScreeningWithKimi } from './providers/kimi';
import {
	AiConfigurationError,
	AiProviderError,
	type AiAnalysisResponse,
	type AnalyzeOptions
} from './shared';

export { AiConfigurationError, AiProviderError, analyzeScreeningWithKimi };

type AiProvider = 'gemini' | 'kimi';

export async function analyzeScreening(
	payload: ScreeningDraftPayload,
	options: AnalyzeOptions = {}
): Promise<AiAnalysisResponse> {
	const provider = getProvider();

	console.info('ai.analysis.provider.selected', {
		provider,
		screeningId: options.screeningId,
		observed: payload.summary.overall.observed,
		yes: payload.summary.overall.yes,
		no: payload.summary.overall.no,
		unobserved: payload.summary.overall.unobserved
	});

	if (provider === 'kimi') {
		return analyzeScreeningWithKimi(payload, options);
	}

	return analyzeScreeningWithGemini(payload, options);
}

function getProvider(): AiProvider {
	const value = (env.AI_PROVIDER || 'gemini').toLowerCase();
	return value === 'kimi' ? 'kimi' : 'gemini';
}
