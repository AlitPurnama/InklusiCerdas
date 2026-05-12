import { and, count, desc, eq, isNotNull, isNull, or } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { screening } from '$lib/server/db/schema';
import type { ScreeningAnalysisResult, ScreeningDbStatus } from '$lib/screening/types';

export type ScreeningSummaryStats = {
	totalCount: number;
	draftCount: number;
	readyCount: number;
	analyzedCount: number;
};

export type SafeScreeningSummaryItem = {
	id: string;
	shortId: string;
	displayName: string;
	status: 'draft' | 'ready' | 'selesai';
	statusLabel: 'Draft' | 'Siap Dianalisis' | 'Sudah Dianalisis';
	updatedAt: string;
	dateLabel: string;
	actionLabel: string;
	actionHref: string;
};

export type RecentScreeningActivity = {
	id: string;
	title: string;
	meta: string;
	tone: 'amber' | 'teal' | 'blue';
};

type SummaryRow = {
	id: string;
	name: string | null;
	status: ScreeningDbStatus;
	screeningDate: string | null;
	createdAt: Date;
	updatedAt: Date;
	analysisResult: ScreeningAnalysisResult | null;
};

export async function getScreeningDashboardStats(): Promise<ScreeningSummaryStats> {
	return getStats();
}

export async function getRecentScreeningActivities(limit = 5): Promise<RecentScreeningActivity[]> {
	const rows = await getRecentRows(limit);
	return rows.map(toActivity);
}

export async function getLatestDraftScreening(): Promise<SafeScreeningSummaryItem | null> {
	const rows = await db
		.select(summarySelect)
		.from(screening)
		.where(eq(screening.status, 'DRAFT'))
		.orderBy(desc(screening.updatedAt))
		.limit(1);

	return rows[0] ? toSummaryItem(rows[0]) : null;
}

export async function getScreeningReportSummary(limit = 20) {
	const [stats, rows] = await Promise.all([getStats(), getRecentRows(limit)]);
	const analyzedPercentage =
		stats.totalCount === 0 ? 0 : Math.round((stats.analyzedCount / stats.totalCount) * 100);

	return {
		stats,
		analyzedPercentage,
		draftRemainingCount: stats.draftCount,
		readyPendingCount: stats.readyCount,
		screenings: rows.map(toSummaryItem)
	};
}

const summarySelect = {
	id: screening.id,
	name: screening.name,
	status: screening.status,
	screeningDate: screening.screeningDate,
	createdAt: screening.createdAt,
	updatedAt: screening.updatedAt,
	analysisResult: screening.analysisResult
};

async function getStats(): Promise<ScreeningSummaryStats> {
	const [totalRows, draftRows, readyRows, analyzedRows] = await Promise.all([
		db.select({ value: count() }).from(screening),
		db.select({ value: count() }).from(screening).where(eq(screening.status, 'DRAFT')),
		db
			.select({ value: count() })
			.from(screening)
			.where(and(eq(screening.status, 'READY'), isNull(screening.analysisResult))),
		db
			.select({ value: count() })
			.from(screening)
			.where(or(eq(screening.status, 'ANALYZED'), isNotNull(screening.analysisResult)))
	]);

	return {
		totalCount: toCount(totalRows[0]?.value),
		draftCount: toCount(draftRows[0]?.value),
		readyCount: toCount(readyRows[0]?.value),
		analyzedCount: toCount(analyzedRows[0]?.value)
	};
}

async function getRecentRows(limit: number): Promise<SummaryRow[]> {
	return db.select(summarySelect).from(screening).orderBy(desc(screening.updatedAt)).limit(limit);
}

function toSummaryItem(row: SummaryRow): SafeScreeningSummaryItem {
	const status = getViewStatus(row);
	const shortId = getShortId(row.id);

	return {
		id: row.id,
		shortId,
		displayName: getSafeDisplayName(row.name, shortId),
		status,
		statusLabel: getStatusLabel(status),
		updatedAt: formatDateTime(row.updatedAt),
		dateLabel: row.screeningDate ? formatIsoDate(row.screeningDate) : formatDateTime(row.updatedAt),
		actionLabel:
			status === 'draft' ? 'Lanjutkan Draft' : status === 'ready' ? 'Analisis AI' : 'Lihat Hasil',
		actionHref: status === 'draft' ? `/screening/${row.id}/edit` : `/hasil-analisis?id=${row.id}`
	};
}

function toActivity(row: SummaryRow): RecentScreeningActivity {
	const item = toSummaryItem(row);

	if (item.status === 'draft') {
		return {
			id: row.id,
			title: `Draft ${item.displayName} tersimpan`,
			meta: item.updatedAt,
			tone: 'amber'
		};
	}

	if (item.status === 'ready') {
		return {
			id: row.id,
			title: `Screening ${item.shortId} siap dianalisis`,
			meta: item.updatedAt,
			tone: 'teal'
		};
	}

	return {
		id: row.id,
		title: `Hasil analisis ${item.displayName} selesai`,
		meta: item.updatedAt,
		tone: 'blue'
	};
}

function getViewStatus(row: SummaryRow): SafeScreeningSummaryItem['status'] {
	if (row.status === 'ANALYZED' || row.analysisResult) return 'selesai';
	if (row.status === 'READY') return 'ready';
	return 'draft';
}

function getStatusLabel(status: SafeScreeningSummaryItem['status']) {
	if (status === 'draft') return 'Draft';
	if (status === 'ready') return 'Siap Dianalisis';
	return 'Sudah Dianalisis';
}

function getShortId(id: string) {
	return `#${id.slice(0, 4).toUpperCase()}`;
}

function getSafeDisplayName(name: string | null, shortId: string) {
	const trimmed = name?.trim() ?? '';
	if (!trimmed) return `Screening ${shortId}`;
	if (/AUDIT_|RAHASIA|SECRET|PRIVATE/i.test(trimmed)) return `Siswa ${shortId}`;

	const parts = trimmed.split(/\s+/).filter(Boolean);
	const initials = parts
		.slice(0, 2)
		.map((part) => `${part[0]?.toUpperCase()}.`)
		.join(' ');

	return `Siswa ${initials}`.trim();
}

function formatIsoDate(value: string) {
	const parsed = new Date(`${value}T00:00:00`);
	if (Number.isNaN(parsed.getTime())) return value;
	return formatDate(parsed);
}

function formatDateTime(value: Date) {
	return new Intl.DateTimeFormat('id-ID', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit'
	}).format(value);
}

function formatDate(value: Date) {
	return new Intl.DateTimeFormat('id-ID', {
		day: 'numeric',
		month: 'long',
		year: 'numeric'
	}).format(value);
}

function toCount(value: unknown) {
	return Number(value ?? 0);
}
