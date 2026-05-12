import { listScreenings } from '$lib/server/screenings/repository';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	try {
		return {
			screenings: await listScreenings(),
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
