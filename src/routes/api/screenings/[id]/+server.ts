import { json } from '@sveltejs/kit';
import {
	deleteDraftScreening,
	getScreeningById,
	getSubmissionValidationError,
	isScreeningDraftPayload,
	updateScreening
} from '$lib/server/screenings/repository';
import type { ScreeningDbStatus, ScreeningDraftPayload } from '$lib/screening/types';
import type { RequestHandler } from './$types';

type ScreeningWriteRequest = {
	status?: ScreeningDbStatus;
	payload?: unknown;
};

export const GET: RequestHandler = async ({ params }) => {
	const screening = await getScreeningById(params.id);

	if (!screening) {
		return json({ success: false, message: 'Screening tidak ditemukan' }, { status: 404 });
	}

	return json({ success: true, data: screening });
};

export const PUT: RequestHandler = async ({ params, request }) => {
	const existing = await getScreeningById(params.id);
	if (!existing) {
		return json({ success: false, message: 'Screening tidak ditemukan' }, { status: 404 });
	}

	if (existing.status !== 'DRAFT') {
		return json(
			{ success: false, message: 'Hanya draft yang bisa diedit dari endpoint ini' },
			{ status: 400 }
		);
	}

	const body: unknown = await request.json().catch(() => null);
	const parsed = parseScreeningWriteRequest(body);
	if (!parsed) {
		return json({ success: false, message: 'Payload screening tidak valid' }, { status: 400 });
	}

	if (parsed.status === 'READY') {
		const validationError = getSubmissionValidationError(parsed.payload);
		if (validationError) {
			return json({ success: false, message: validationError }, { status: 400 });
		}
	}

	const screening = await updateScreening(params.id, parsed.payload, parsed.status);
	return json({ success: true, data: screening });
};

export const DELETE: RequestHandler = async ({ params }) => {
	const existing = await getScreeningById(params.id);
	if (!existing) {
		return json({ success: false, message: 'Screening tidak ditemukan' }, { status: 404 });
	}

	if (existing.status !== 'DRAFT') {
		return json(
			{ success: false, message: 'Hanya draft yang boleh dihapus saat ini' },
			{ status: 400 }
		);
	}

	const deleted = await deleteDraftScreening(params.id);
	if (!deleted) {
		return json({ success: false, message: 'Draft gagal dihapus' }, { status: 500 });
	}

	return json({ success: true });
};

function parseScreeningWriteRequest(
	body: unknown
): { status: 'DRAFT' | 'READY'; payload: ScreeningDraftPayload } | null {
	if (isScreeningDraftPayload(body)) {
		return { status: 'DRAFT', payload: body };
	}

	if (!body || typeof body !== 'object') return null;

	const request = body as ScreeningWriteRequest;
	const status = request.status ?? 'DRAFT';
	if (status !== 'DRAFT' && status !== 'READY') return null;
	if (!isScreeningDraftPayload(request.payload)) return null;

	return { status, payload: request.payload };
}
