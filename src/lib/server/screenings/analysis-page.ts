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
		return {
			screenings: [],
			selected: null,
			loadError:
				error instanceof Error
					? `Gagal memuat hasil analisis: ${error.message}`
					: 'Gagal memuat hasil analisis'
		};
	}
}
