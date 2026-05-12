import { error } from '@sveltejs/kit';
import { getScreeningById } from '$lib/server/screenings/repository';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const screening = await getScreeningById(params.id);

	if (!screening) {
		error(404, 'Screening tidak ditemukan');
	}

	if (screening.status !== 'DRAFT') {
		error(400, 'Hanya draft yang bisa dilanjutkan dari halaman ini');
	}

	return {
		draft: {
			id: screening.id,
			status: screening.status,
			payload: screening.rawPayload
		}
	};
};
