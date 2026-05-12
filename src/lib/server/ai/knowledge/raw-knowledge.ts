import rawKnowledgeJson from './raw-knowledge.json';
import type { ScreeningKnowledgeArea } from './screening-reference';

export type RawKnowledgeSource = {
	title: string;
	filename: string;
	summary: string;
	limitations: string[];
};

export type RawKnowledgePrinciple = {
	title: string;
	description: string;
	page?: string;
};

export type RawKnowledgeInterpretationRule = {
	topic: string;
	rule: string;
	page?: string;
};

export type RawKnowledgeParentLanguageRule = {
	rule: string;
	example?: string;
	page?: string;
};

export type RawKnowledgeRecommendation = {
	area: string;
	signals: string[];
	teacherStrategies: string[];
	parentStrategies: string[];
	assessmentFollowUp: string[];
	avoid: string[];
	page?: string;
	notes?: string;
};

export type RawKnowledge = {
	source: RawKnowledgeSource;
	principles: RawKnowledgePrinciple[];
	interpretationRules: RawKnowledgeInterpretationRule[];
	recommendations: RawKnowledgeRecommendation[];
	parentLanguageRules: RawKnowledgeParentLanguageRule[];
	nonDiagnosisSafetyRules: string[];
};

export const rawKnowledge = rawKnowledgeJson as RawKnowledge;

const rawAreaByOperationalArea: Record<ScreeningKnowledgeArea, string[]> = {
	umum: ['umum'],
	penglihatan: ['penglihatan'],
	pendengaran: ['pendengaran'],
	'berpikir-kognitif': ['berpikir-kognitif'],
	fisik: ['fisik'],
	'sosial-komunikasi': ['sosial-emosional'],
	'komunikasi-sosial-dan-perilaku-berulang': ['kombinasi'],
	'motorik-fisik': []
};

let hasLoggedRawLoaded = false;

export function getRawKnowledgeSource() {
	logRawLoaded();
	return rawKnowledge.source;
}

export function getRawRecommendationsByArea(area: ScreeningKnowledgeArea) {
	logRawLoaded();
	const rawAreas = rawAreaByOperationalArea[area] ?? [];
	return rawKnowledge.recommendations.filter((recommendation) =>
		rawAreas.includes(recommendation.area)
	);
}

export function getRawRecommendationCount() {
	return rawKnowledge.recommendations.length;
}

function logRawLoaded() {
	if (hasLoggedRawLoaded) return;
	hasLoggedRawLoaded = true;

	console.info('ai.analysis.knowledge.raw_loaded', {
		sourceTitle: rawKnowledge.source.title,
		rawRecommendationCount: rawKnowledge.recommendations.length
	});
}
