import { json } from '@sveltejs/kit';
import {
	getScreeningById,
	isScreeningDraftPayload,
	updateScreeningDraft
} from '$lib/server/screenings/repository';
import type { RequestHandler } from './$types';

export const PUT: RequestHandler = async ({ params, request }) => {
	const existing = await getScreeningById(params.id);
	if (!existing) {
		return json({ success: false, message: 'Screening tidak ditemukan' }, { status: 404 });
	}

	if (existing.status !== 'DRAFT') {
		return json({ success: false, message: 'Hanya draft yang bisa diperbarui' }, { status: 400 });
	}

	const payload: unknown = await request.json().catch(() => null);
	if (!isScreeningDraftPayload(payload)) {
		return json({ success: false, message: 'Payload screening tidak valid' }, { status: 400 });
	}

	const screening = await updateScreeningDraft(params.id, payload);
	return json({ success: true, data: screening });
};
