import { json } from '@sveltejs/kit';
import {
	createScreening,
	getSubmissionValidationError,
	isScreeningDraftPayload,
	listScreenings
} from '$lib/server/screenings/repository';
import type { ScreeningDbStatus, ScreeningDraftPayload } from '$lib/screening/types';
import type { RequestHandler } from './$types';

type ScreeningWriteRequest = {
	status?: ScreeningDbStatus;
	payload?: unknown;
};

export const GET: RequestHandler = async () => {
	try {
		const screenings = await listScreenings();
		return json({ success: true, data: screenings });
	} catch (error) {
		logSafeDbError('screening.list.failed', error);
		return json({ success: false, message: 'Gagal memuat daftar screening' }, { status: 500 });
	}
};

export const POST: RequestHandler = async ({ request }) => {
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

	try {
		const screening = await createScreening(parsed.payload, parsed.status);
		return json({ success: true, data: screening }, { status: 201 });
	} catch (error) {
		logSafeDbError('screening.create.failed', error, {
			status: parsed.status,
			observed: parsed.payload.summary.overall.observed,
			yes: parsed.payload.summary.overall.yes,
			no: parsed.payload.summary.overall.no,
			unobserved: parsed.payload.summary.overall.unobserved
		});
		return json({ success: false, message: 'Gagal menyimpan screening' }, { status: 500 });
	}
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

function logSafeDbError(event: string, error: unknown, metadata: Record<string, unknown> = {}) {
	console.error(event, {
		...metadata,
		errorType: error instanceof Error ? error.name : 'unknown'
	});
}
