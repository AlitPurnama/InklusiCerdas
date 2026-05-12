import {
	getLatestDraftScreening,
	getRecentScreeningActivities,
	getScreeningDashboardStats
} from '$lib/server/screenings/summary';
import type { PageServerLoad } from './$types';

const emptyStats = {
	totalCount: 0,
	draftCount: 0,
	readyCount: 0,
	analyzedCount: 0
};

export const load: PageServerLoad = async () => {
	try {
		const [stats, activities, latestDraft] = await Promise.all([
			getScreeningDashboardStats(),
			getRecentScreeningActivities(),
			getLatestDraftScreening()
		]);

		console.info('dashboard.summary.loaded', stats);

		return {
			stats,
			activities,
			latestDraft,
			loadError: ''
		};
	} catch {
		console.error('dashboard.summary.failed', { reason: 'database_query_failed' });

		return {
			stats: emptyStats,
			activities: [],
			latestDraft: null,
			loadError: 'Gagal memuat ringkasan dashboard.'
		};
	}
};
