import { getScreeningById, listScreenings } from '$lib/server/screenings/repository';

export async function loadAnalysisPageData(url: URL) {
	const selectedId = url.searchParams.get('id') ?? '';

	try {
		const [screenings, selected] = await Promise.all([
			listScreenings(),
			selectedId ? getScreeningById(selectedId) : Promise.resolve(null)
		]);

		return {
			screenings,
			selected,
			loadError: ''
		};
	} catch (error) {
		console.error('analysis.page.load.failed', {
			errorType: error instanceof Error ? error.name : 'unknown'
		});

		return {
			screenings: [],
			selected: null,
			loadError: 'Gagal memuat hasil analisis. Coba ulangi beberapa saat lagi.'
		};
	}
}
