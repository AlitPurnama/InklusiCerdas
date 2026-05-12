import { listScreenings } from '$lib/server/screenings/repository';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	try {
		return {
			screenings: await listScreenings(),
			loadError: ''
		};
	} catch (error) {
		return {
			screenings: [],
			loadError:
				error instanceof Error
					? `Gagal memuat data screening: ${error.message}`
					: 'Gagal memuat data screening'
		};
	}
};
