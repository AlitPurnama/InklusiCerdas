import { getScreeningReportSummary } from '$lib/server/screenings/summary';
import type { PageServerLoad } from './$types';

const emptyReport = {
	stats: {
		totalCount: 0,
		draftCount: 0,
		readyCount: 0,
		analyzedCount: 0
	},
	analyzedPercentage: 0,
	draftRemainingCount: 0,
	readyPendingCount: 0,
	screenings: []
};

export const load: PageServerLoad = async () => {
	try {
		const report = await getScreeningReportSummary();

		console.info('laporan.summary.loaded', report.stats);

		return {
			report,
			loadError: ''
		};
	} catch {
		console.error('laporan.summary.failed', { reason: 'database_query_failed' });

		return {
			report: emptyReport,
			loadError: 'Gagal memuat laporan screening.'
		};
	}
};
