import type { IndicatedCategory, SerializedScreeningSection } from '$lib/screening/types';
import {
	screeningReferenceKnowledge,
	type ScreeningKnowledgeArea,
	type ScreeningRecommendation
} from './screening-reference';
import {
	getRawKnowledgeSource,
	getRawRecommendationCount,
	getRawRecommendationsByArea,
	type RawKnowledgeRecommendation
} from './raw-knowledge';

type ScreeningContextInput = {
	indicatedCategories?: IndicatedCategory[];
	sections?: {
		observation?: SerializedScreeningSection[];
		motoric?: SerializedScreeningSection[];
	};
};

export type ScreeningKnowledgeContext = {
	source: {
		title: string;
		selectedPages: string[];
	};
	principles: string[];
	interpretationRules: string[];
	parentLanguageRules: string[];
	nonDiagnosisSafetyRules: string[];
	recommendations: ScreeningRecommendation[];
	selectedKnowledgeAreas: ScreeningKnowledgeArea[];
	selectedPages: string[];
	rawRecommendationCount: number;
	fallbackUsed: boolean;
};

const MAX_SELECTED_AREAS = 3;
const MAX_SIGNALS_PER_AREA = 4;
const MAX_CLASSROOM_STRATEGIES_PER_AREA = 4;
const MAX_HOME_SUGGESTIONS_PER_AREA = 3;
const MAX_FOLLOW_UP_PER_AREA = 3;
const MAX_AVOID_RULES_TOTAL = 3;

const categoryAreaMap: Record<string, ScreeningKnowledgeArea[]> = {
	penglihatan: ['penglihatan'],
	pendengaran: ['pendengaran'],
	berpikir: ['berpikir-kognitif'],
	fisik: ['fisik'],
	autisme: ['sosial-komunikasi', 'komunikasi-sosial-dan-perilaku-berulang'],
	'motorik-kasar': ['motorik-fisik', 'fisik', 'umum'],
	'motorik-halus': ['motorik-fisik', 'umum']
};

export function buildScreeningContext(input: ScreeningContextInput): ScreeningKnowledgeContext {
	const relevantCategoryIds = getRelevantCategoryIds(input);
	const selectedAreas = new Set<ScreeningKnowledgeArea>();

	for (const categoryId of relevantCategoryIds) {
		for (const area of categoryAreaMap[categoryId] ?? []) {
			if (screeningReferenceKnowledge.recommendations[area]) selectedAreas.add(area);
		}
	}

	const fallbackUsed = selectedAreas.size === 0;
	if (fallbackUsed) selectedAreas.add('umum');

	const selectedKnowledgeAreas = trimOverlappingAreas([...selectedAreas]).slice(0, MAX_SELECTED_AREAS);
	const source = getRawKnowledgeSource();
	const rawRecommendationCount = getRawRecommendationCount();
	const avoidBudget = { remaining: MAX_AVOID_RULES_TOTAL };
	const recommendations = selectedKnowledgeAreas.map((area) =>
		buildCompactRecommendation(area, avoidBudget)
	);
	const selectedPages = [
		...new Set(recommendations.map((recommendation) => recommendation.sourcePage).filter(Boolean))
	] as string[];

	console.info('ai.analysis.knowledge.raw_mapped', {
		sourceTitle: source.title,
		rawRecommendationCount,
		selectedAreas: selectedKnowledgeAreas,
		selectedPages
	});

	return {
		source: {
			title: source.title,
			selectedPages
		},
		principles: screeningReferenceKnowledge.principles,
		interpretationRules: screeningReferenceKnowledge.interpretationRules,
		parentLanguageRules: screeningReferenceKnowledge.parentLanguageRules,
		nonDiagnosisSafetyRules: screeningReferenceKnowledge.nonDiagnosisSafetyRules,
		recommendations,
		selectedKnowledgeAreas,
		selectedPages,
		rawRecommendationCount,
		fallbackUsed
	};
}

function buildCompactRecommendation(
	area: ScreeningKnowledgeArea,
	avoidBudget: { remaining: number }
): ScreeningRecommendation {
	const operational = screeningReferenceKnowledge.recommendations[area];
	const raw = getRawRecommendationsByArea(area).map(normalizeRawRecommendation);
	const sourcePage = firstText(raw.map((recommendation) => recommendation.page));
	const sourceNotes = firstText(raw.map((recommendation) => recommendation.notes));
	const signals = uniqueFlatMap(raw, (recommendation) => recommendation.signals).slice(
		0,
		MAX_SIGNALS_PER_AREA
	);
	const rawClassroomStrategies = uniqueFlatMap(raw, (recommendation) =>
		recommendation.teacherStrategies
	);
	const rawHomeSuggestions = uniqueFlatMap(raw, (recommendation) => recommendation.parentStrategies);
	const rawFollowUp = uniqueFlatMap(raw, (recommendation) => recommendation.assessmentFollowUp);
	const rawAvoid = uniqueFlatMap(raw, (recommendation) => recommendation.avoid).slice(
		0,
		avoidBudget.remaining
	);

	avoidBudget.remaining -= rawAvoid.length;

	return {
		...operational,
		classroomStrategies: mergeLimited(
			operational.classroomStrategies,
			rawClassroomStrategies,
			MAX_CLASSROOM_STRATEGIES_PER_AREA
		),
		homeSuggestions: mergeLimited(
			operational.homeSuggestions,
			rawHomeSuggestions,
			MAX_HOME_SUGGESTIONS_PER_AREA
		),
		followUp: mergeLimited(operational.followUp, rawFollowUp, MAX_FOLLOW_UP_PER_AREA),
		sourcePage,
		sourceNotes,
		signals,
		avoid: rawAvoid
	};
}

function normalizeRawRecommendation(
	recommendation: RawKnowledgeRecommendation
): RawKnowledgeRecommendation {
	const isCombinationArea = recommendation.area === 'kombinasi';

	return {
		...recommendation,
		notes: isCombinationArea ? undefined : stripClinicalNotes(recommendation.notes),
		assessmentFollowUp: recommendation.assessmentFollowUp.filter(isRelevantFollowUp)
	};
}

function stripClinicalNotes(value?: string) {
	if (!value) return undefined;
	if (/autisme|tunagrahita|disleksia|disgrafia|diskalkulia/i.test(value)) return undefined;
	return value;
}

function isRelevantFollowUp(value: string) {
	return !/\b(9|18|24|30)\s*bulan\b/i.test(value);
}

function mergeLimited(primary: string[], secondary: string[], limit: number) {
	return uniqueStrings([...primary, ...secondary]).slice(0, limit);
}

function uniqueFlatMap<T>(items: T[], select: (item: T) => string[] | undefined) {
	return uniqueStrings(items.flatMap((item) => select(item) ?? []));
}

function uniqueStrings(items: string[]) {
	return [...new Set(items.map((item) => item.trim()).filter(Boolean))];
}

function firstText(items: Array<string | undefined>) {
	return items.find((item) => item?.trim())?.trim();
}

function getRelevantCategoryIds(input: ScreeningContextInput) {
	const ids = new Set<string>();

	for (const category of input.indicatedCategories ?? []) {
		if (category.id.startsWith('motorik-')) continue;
		if (category.yesCount > 0) ids.add(category.id);
	}

	for (const section of input.sections?.observation ?? []) {
		if (section.summary.yes > 0) ids.add(section.id);
	}

	for (const section of input.sections?.motoric ?? []) {
		if (section.summary.no > 0) ids.add(section.id);
	}

	return [...ids];
}

function trimOverlappingAreas(areas: ScreeningKnowledgeArea[]) {
	const uniqueAreas = [...new Set(areas)];
	if (
		uniqueAreas.includes('sosial-komunikasi') &&
		uniqueAreas.includes('komunikasi-sosial-dan-perilaku-berulang')
	) {
		return uniqueAreas.filter((area) => area !== 'sosial-komunikasi');
	}

	return uniqueAreas;
}
