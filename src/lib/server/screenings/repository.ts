import { randomUUID } from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { screening } from '$lib/server/db/schema';
import type {
	ScreeningAnalysisResult,
	ScreeningDbStatus,
	ScreeningDraftPayload,
	ScreeningListItem,
	ScreeningParentSummary,
	StudentIdentity
} from '$lib/screening/types';

type ScreeningRow = typeof screening.$inferSelect;
type WritableScreeningStatus = Extract<ScreeningDbStatus, 'DRAFT' | 'READY'>;

const MIN_SUBMIT_OBSERVED_ITEMS = 1;

export function isScreeningDraftPayload(value: unknown): value is ScreeningDraftPayload {
	if (!value || typeof value !== 'object') return false;
	const payload = value as Partial<ScreeningDraftPayload>;
	const student = payload.student as Partial<StudentIdentity> | undefined;

	return (
		payload.schemaVersion === 'inklusicerdas.screening.v1' &&
		Boolean(student) &&
		[
			'registrationNumber',
			'name',
			'birthPlace',
			'birthDate',
			'gender',
			'address',
			'guardianName',
			'schoolYear',
			'screeningDate'
		].every((key) => typeof student?.[key as keyof StudentIdentity] === 'string') &&
		Boolean(payload.summary) &&
		Boolean(payload.raw?.responses && typeof payload.raw.responses === 'object') &&
		Boolean(payload.raw?.notes && typeof payload.raw.notes === 'object') &&
		Boolean(payload.sections?.observation) &&
		Boolean(payload.sections?.motoric)
	);
}

export function getSubmissionValidationError(payload: ScreeningDraftPayload) {
	const student = payload.student;
	if (
		!student.name.trim() ||
		!student.birthPlace.trim() ||
		!student.birthDate ||
		!student.gender ||
		!student.address.trim()
	) {
		return 'Lengkapi identitas wajib sebelum menyelesaikan screening.';
	}

	if (payload.summary.overall.observed < MIN_SUBMIT_OBSERVED_ITEMS) {
		return 'Isi minimal satu item observasi sebelum menyelesaikan screening.';
	}

	return '';
}

export function calculateAgeMonths(birthDate: string) {
	const parsed = new Date(`${birthDate}T00:00:00`);
	if (Number.isNaN(parsed.getTime())) return null;

	const now = new Date();
	const monthDiff =
		(now.getFullYear() - parsed.getFullYear()) * 12 + (now.getMonth() - parsed.getMonth());
	return Math.max(0, monthDiff - (now.getDate() < parsed.getDate() ? 1 : 0));
}

export async function createScreening(
	payload: ScreeningDraftPayload,
	status: WritableScreeningStatus = 'DRAFT'
) {
	const id = randomUUID();
	const student = payload.student;
	const startedAt = Date.now();

	await db.insert(screening).values({
		id,
		status,
		registrationNumber: emptyToNull(student.registrationNumber),
		name: emptyToNull(student.name),
		birthPlace: emptyToNull(student.birthPlace),
		birthDate: emptyToNull(student.birthDate),
		ageMonths: calculateAgeMonths(student.birthDate),
		gender: emptyToNull(student.gender),
		address: emptyToNull(student.address),
		guardianName: emptyToNull(student.guardianName),
		schoolYear: emptyToNull(student.schoolYear),
		screeningDate: emptyToNull(student.screeningDate),
		rawPayload: payload,
		summary: payload.summary
	});

	logScreeningEvent(status === 'DRAFT' ? 'screening.draft.created' : 'screening.submitted', {
		screeningId: id,
		status,
		durationMs: Date.now() - startedAt,
		answeredCount: payload.summary.overall.observed
	});

	return getScreeningById(id);
}

export async function updateScreening(
	id: string,
	payload: ScreeningDraftPayload,
	status: WritableScreeningStatus = 'DRAFT'
) {
	const student = payload.student;
	const startedAt = Date.now();

	const result = await db
		.update(screening)
		.set({
			status,
			registrationNumber: emptyToNull(student.registrationNumber),
			name: emptyToNull(student.name),
			birthPlace: emptyToNull(student.birthPlace),
			birthDate: emptyToNull(student.birthDate),
			ageMonths: calculateAgeMonths(student.birthDate),
			gender: emptyToNull(student.gender),
			address: emptyToNull(student.address),
			guardianName: emptyToNull(student.guardianName),
			schoolYear: emptyToNull(student.schoolYear),
			screeningDate: emptyToNull(student.screeningDate),
			rawPayload: payload,
			summary: payload.summary,
			analysisResult: null,
			parentSummary: null
		})
		.where(and(eq(screening.id, id), eq(screening.status, 'DRAFT')));

	const affectedRows = getAffectedRows(result);
	if (affectedRows > 0) {
		logScreeningEvent(status === 'DRAFT' ? 'screening.draft.updated' : 'screening.submitted', {
			screeningId: id,
			status,
			durationMs: Date.now() - startedAt,
			answeredCount: payload.summary.overall.observed
		});
	}

	return getScreeningById(id);
}

export const updateScreeningDraft = (id: string, payload: ScreeningDraftPayload) =>
	updateScreening(id, payload, 'DRAFT');

export async function getScreeningById(id: string) {
	const rows = await db.select().from(screening).where(eq(screening.id, id)).limit(1);
	return rows[0] ?? null;
}

export async function listScreenings() {
	const rows = await db.select().from(screening).orderBy(desc(screening.updatedAt)).limit(100);
	return rows.map(toListItem);
}

export async function deleteDraftScreening(id: string) {
	const startedAt = Date.now();
	const result = await db
		.delete(screening)
		.where(and(eq(screening.id, id), eq(screening.status, 'DRAFT')));
	const affectedRows = getAffectedRows(result);

	if (affectedRows > 0) {
		logScreeningEvent('screening.draft.deleted', {
			screeningId: id,
			status: 'DRAFT',
			durationMs: Date.now() - startedAt
		});
	}

	return affectedRows > 0;
}

export async function saveScreeningAnalysis(
	id: string,
	analysisResult: ScreeningAnalysisResult,
	parentSummary: ScreeningParentSummary
) {
	await db
		.update(screening)
		.set({
			status: 'ANALYZED',
			analysisResult,
			parentSummary
		})
		.where(eq(screening.id, id));

	return getScreeningById(id);
}

export function toListItem(row: ScreeningRow): ScreeningListItem {
	const status = row.status === 'ANALYZED' ? 'selesai' : row.status === 'READY' ? 'ready' : 'draft';

	return {
		id: row.id,
		name: row.name || `Screening #${row.id.slice(0, 4).toUpperCase()}`,
		screeningId: row.registrationNumber || row.id.slice(0, 8).toUpperCase(),
		age: formatAge(row.ageMonths),
		updatedAt: formatDate(row.updatedAt),
		status,
		dbStatus: row.status,
		actionLabel:
			row.status === 'ANALYZED'
				? 'Lihat Hasil'
				: row.status === 'READY'
					? 'Analisis AI'
					: 'Lanjutkan Screening',
		actionHref:
			row.status === 'ANALYZED' || row.status === 'READY'
				? `/hasil-analisis?id=${row.id}`
				: `/screening/${row.id}/edit`
	};
}

export function canAnalyze(status: ScreeningDbStatus) {
	return status === 'READY' || status === 'ANALYZED';
}

function formatAge(ageMonths: number | null) {
	if (ageMonths === null) return 'Usia belum dihitung';
	const years = Math.floor(ageMonths / 12);
	const months = ageMonths % 12;
	if (years === 0) return `${months} bulan`;
	if (months === 0) return `${years} tahun`;
	return `${years} tahun ${months} bulan`;
}

function formatDate(value: Date) {
	return new Intl.DateTimeFormat('id-ID', {
		day: 'numeric',
		month: 'long',
		year: 'numeric'
	}).format(value);
}

function emptyToNull(value: string) {
	const trimmed = value.trim();
	return trimmed ? trimmed : null;
}

function getAffectedRows(result: unknown) {
	const candidate = Array.isArray(result) ? result[0] : result;
	if (!candidate || typeof candidate !== 'object') return 0;
	const rowsAffected =
		'rowsAffected' in candidate
			? candidate.rowsAffected
			: 'affectedRows' in candidate
				? candidate.affectedRows
				: 0;
	return Number(rowsAffected ?? 0);
}

function logScreeningEvent(
	event: string,
	metadata: {
		screeningId: string;
		status: ScreeningDbStatus;
		durationMs?: number;
		answeredCount?: number;
	}
) {
	console.info(event, metadata);
}
