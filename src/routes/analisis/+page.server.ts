import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	const target = `/hasil-analisis${url.search}`;

	redirect(303, target);
};
