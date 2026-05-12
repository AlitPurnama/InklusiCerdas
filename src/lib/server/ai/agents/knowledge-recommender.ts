import type {
	ScreeningKnowledgeArea,
	ScreeningRecommendation
} from '$lib/server/ai/knowledge/screening-reference';
import { screeningReferenceKnowledge } from '$lib/server/ai/knowledge/screening-reference';
import { getRawRecommendationsByArea } from '$lib/server/ai/knowledge/raw-knowledge';
import type { ScreeningInterpreterResult } from './screening-interpreter';

export type KnowledgeRecommendationResult = {
	selectedAreas: ScreeningKnowledgeArea[];
	teacherStrategies: string[];
	homeSuggestions: string[];
	followUp: string[];
	avoidRules: string[];
	parentLanguageRules: string[];
	sourcePages: string[];
};

const MAX_SELECTED_AREAS = 3;
const MAX_TEACHER_STRATEGIES = 6;
const MAX_HOME_SUGGESTIONS = 4;
const MAX_FOLLOW_UP = 4;
const MAX_AVOID_RULES = 3;
const MAX_PARENT_LANGUAGE_RULES = 3;

export function recommendKnowledge(
	interpreterResult: ScreeningInterpreterResult
): KnowledgeRecommendationResult {
	const selectedAreas = selectAreas(interpreterResult);
	const recommendations: ScreeningRecommendation[] = selectedAreas.map(
		(area) => screeningReferenceKnowledge.recommendations[area]
	);
	const rawRecommendations = selectedAreas.flatMap((area) => getRawRecommendationsByArea(area));

	return {
		selectedAreas,
		teacherStrategies: uniqueStrings(
			recommendations
				.flatMap((recommendation) => recommendation.classroomStrategies)
				.concat(rawRecommendations.flatMap((recommendation) => recommendation.teacherStrategies))
		).slice(0, MAX_TEACHER_STRATEGIES),
		homeSuggestions: uniqueStrings(
			recommendations
				.flatMap((recommendation) => recommendation.homeSuggestions)
				.concat(rawRecommendations.flatMap((recommendation) => recommendation.parentStrategies))
		).slice(0, MAX_HOME_SUGGESTIONS),
		followUp: uniqueStrings(
			recommendations
				.flatMap((recommendation) => recommendation.followUp)
				.concat(rawRecommendations.flatMap((recommendation) => recommendation.assessmentFollowUp))
				.filter(isRelevantFollowUp)
		).slice(0, MAX_FOLLOW_UP),
		avoidRules: uniqueStrings(
			recommendations
				.flatMap((recommendation) => recommendation.avoid ?? [])
				.concat(rawRecommendations.flatMap((recommendation) => recommendation.avoid))
		).slice(0, MAX_AVOID_RULES),
		parentLanguageRules: screeningReferenceKnowledge.parentLanguageRules.slice(
			0,
			MAX_PARENT_LANGUAGE_RULES
		),
		sourcePages: uniqueStrings(rawRecommendations.map((recommendation) => recommendation.page ?? ''))
	};
}

function selectAreas(interpreterResult: ScreeningInterpreterResult) {
	const primary = normalizeAreaSelection(interpreterResult.primaryAreas).slice(0, 2);
	const supporting = normalizeAreaSelection(interpreterResult.supportingAreas).filter(
		(area) => !primary.includes(area)
	);
	const candidates = [...primary, ...supporting];
	const available = candidates.filter((area) => Boolean(screeningReferenceKnowledge.recommendations[area]));
	const selected = trimOverlappingAreas(available).slice(0, MAX_SELECTED_AREAS);

	if (selected.length === 0) return ['umum'] satisfies ScreeningKnowledgeArea[];
	if (selected.length < MAX_SELECTED_AREAS && !selected.includes('umum')) selected.push('umum');

	return selected.slice(0, MAX_SELECTED_AREAS);
}

function normalizeAreaSelection(areas: ScreeningKnowledgeArea[]) {
	const result: ScreeningKnowledgeArea[] = [];

	for (const area of areas) {
		if (area === 'sosial-komunikasi' && result.includes('komunikasi-sosial-dan-perilaku-berulang')) {
			continue;
		}
		if (
			area === 'komunikasi-sosial-dan-perilaku-berulang' &&
			result.includes('sosial-komunikasi')
		) {
			continue;
		}
		result.push(area);
	}

	return uniqueAreas(result);
}

function trimOverlappingAreas(areas: ScreeningKnowledgeArea[]) {
	const hasSocial = areas.includes('sosial-komunikasi');
	const hasRepeated = areas.includes('komunikasi-sosial-dan-perilaku-berulang');
	if (!hasSocial || !hasRepeated) return uniqueAreas(areas);

	return uniqueAreas(areas.filter((area) => area !== 'sosial-komunikasi'));
}

function uniqueAreas(areas: ScreeningKnowledgeArea[]) {
	return [...new Set(areas)];
}

function uniqueStrings(values: string[]) {
	return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

function isRelevantFollowUp(value: string) {
	return !/\b(9|18|24|30)\s*bulan\b/i.test(value);
}
