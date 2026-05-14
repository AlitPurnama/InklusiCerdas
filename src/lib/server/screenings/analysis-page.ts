import { env } from '$env/dynamic/private';
import { getScreeningById, listScreenings } from '$lib/server/screenings/repository';

export async function loadAnalysisPageData(url: URL) {
	const selectedId = url.searchParams.get('id') ?? '';
	const aiAnalysisEnabled = env.AI_ANALYSIS_ENABLED === 'true';

	try {
		const [screenings, selected] = await Promise.all([
			listScreenings(),
			selectedId ? getScreeningById(selectedId) : Promise.resolve(null)
		]);

		return {
			screenings,
			selected,
			aiAnalysisEnabled,
			loadError: ''
		};
	} catch (error) {
		console.error('analysis.page.load.failed', {
			errorType: error instanceof Error ? error.name : 'unknown'
		});

		return {
			screenings: [],
			selected: null,
			aiAnalysisEnabled,
			loadError: 'Gagal memuat hasil analisis. Coba ulangi beberapa saat lagi.'
		};
	}
}
