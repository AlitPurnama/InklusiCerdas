import { loadAnalysisPageData } from '$lib/server/screenings/analysis-page';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => loadAnalysisPageData(url);
