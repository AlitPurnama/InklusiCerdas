import { json } from '@sveltejs/kit';
import { AiConfigurationError, AiProviderError, analyzeScreening } from '$lib/server/ai/kimi';
import {
	canAnalyze,
	getScreeningById,
	saveScreeningAnalysis
} from '$lib/server/screenings/repository';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ params }) => {
	const screening = await getScreeningById(params.id);

	if (!screening) {
		return json({ success: false, message: 'Screening tidak ditemukan' }, { status: 404 });
	}

	if (!canAnalyze(screening.status)) {
		return json(
			{ success: false, message: 'Status screening belum bisa dianalisis' },
			{ status: 400 }
		);
	}

	if (screening.analysisResult && screening.parentSummary) {
		console.info('ai.analysis.cache.hit', {
			screeningId: params.id,
			...getSafeCounts(screening.summary)
		});

		return json({
			success: true,
			data: {
				screening,
				analysis: screening.analysisResult,
				parentSummary: screening.parentSummary,
				cached: true
			}
		});
	}

	console.info('ai.analysis.cache.miss', {
		screeningId: params.id,
		...getSafeCounts(screening.summary)
	});

	try {
		const result = await analyzeScreening(screening.rawPayload, { screeningId: params.id });
		const updated = await saveScreeningAnalysis(params.id, result.analysis, result.parentSummary);

		return json({
			success: true,
			data: {
				screening: updated,
				analysis: result.analysis,
				parentSummary: result.parentSummary
			}
		});
	} catch (error) {
		if (error instanceof AiConfigurationError) {
			return json({ success: false, message: error.message }, { status: 503 });
		}

		if (error instanceof AiProviderError) {
			return json({ success: false, message: error.message }, { status: 502 });
		}

		return json({ success: false, message: 'Gagal melakukan analisis AI' }, { status: 500 });
	}
};

function getSafeCounts(summary: {
	overall: { observed: number; yes: number; no: number; unobserved: number };
}) {
	return {
		observed: summary.overall.observed,
		yes: summary.overall.yes,
		no: summary.overall.no,
		unobserved: summary.overall.unobserved
	};
}
