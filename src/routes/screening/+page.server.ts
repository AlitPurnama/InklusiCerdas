import { env } from '$env/dynamic/private';
import { listScreenings } from '$lib/server/screenings/repository';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const aiAnalysisEnabled = env.AI_ANALYSIS_ENABLED === 'true';

	try {
		const screenings = await listScreenings();

		return {
			screenings: aiAnalysisEnabled
				? screenings
				: screenings.map((screening) =>
						screening.dbStatus === 'READY'
							? { ...screening, actionLabel: 'Tinjau Screening' }
							: screening
					),
			loadError: ''
		};
	} catch (error) {
		console.error('screening.list.page.failed', {
			errorType: error instanceof Error ? error.name : 'unknown'
		});

		return {
			screenings: [],
			loadError: 'Gagal memuat data screening. Coba ulangi beberapa saat lagi.'
		};
	}
};
