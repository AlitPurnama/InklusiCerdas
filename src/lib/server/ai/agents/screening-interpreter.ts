import type { ScreeningAiInput } from '$lib/server/ai/build-screening-ai-input';
import type { ScreeningAnalysisResult } from '$lib/screening/types';
import type { ScreeningKnowledgeArea } from '$lib/server/ai/knowledge/screening-reference';

type CompactSection = ScreeningAiInput['sections'][number];

export type ScreeningInterpreterResult = {
	primaryAreas: ScreeningKnowledgeArea[];
	supportingAreas: ScreeningKnowledgeArea[];
	notableIndicators: string[];
	motoricStrengths: string[];
	motoricPracticeAreas: string[];
	confidenceHint: ScreeningAnalysisResult['levelKeyakinan'];
	confidenceReason: string;
	checklistSummary: {
		observed: number;
		yes: number;
		no: number;
		unobserved: number;
	};
};

type AreaScore = {
	area: ScreeningKnowledgeArea;
	score: number;
	title: string;
};

const sectionAreaMap: Record<string, ScreeningKnowledgeArea[]> = {
	penglihatan: ['penglihatan'],
	pendengaran: ['pendengaran'],
	berpikir: ['berpikir-kognitif'],
	fisik: ['fisik'],
	autisme: ['komunikasi-sosial-dan-perilaku-berulang', 'sosial-komunikasi'],
	'motorik-kasar': ['motorik-fisik'],
	'motorik-halus': ['motorik-fisik']
};

export function interpretScreeningInput(input: ScreeningAiInput): ScreeningInterpreterResult {
	const observationScores = getObservationAreaScores(input.sections);
	const motoricScore = getMotoricAreaScore(input.sections);
	const primaryAreas = getPrimaryAreas(observationScores, motoricScore);
	const supportingAreas = getSupportingAreas(observationScores, motoricScore, primaryAreas);
	const confidenceHint = getConfidenceHint(input, observationScores);

	return {
		primaryAreas,
		supportingAreas,
		notableIndicators: getNotableIndicators(input.sections),
		motoricStrengths: getMotoricStrengths(input.sections),
		motoricPracticeAreas: getMotoricPracticeAreas(input.sections),
		confidenceHint,
		confidenceReason: getConfidenceReason(input, observationScores, confidenceHint),
		checklistSummary: {
			observed: input.summary.overall.observed,
			yes: input.summary.overall.yes,
			no: input.summary.overall.no,
			unobserved: input.summary.overall.unobserved
		}
	};
}

function getObservationAreaScores(sections: CompactSection[]) {
	const scores = new Map<ScreeningKnowledgeArea, AreaScore>();

	for (const section of sections) {
		if (section.type !== 'observation' || section.summary.yes <= 0) continue;

		for (const area of sectionAreaMap[section.id] ?? []) {
			const current = scores.get(area);
			if (!current || section.summary.yes > current.score) {
				scores.set(area, { area, score: section.summary.yes, title: section.title });
			}
		}
	}

	return [...scores.values()].sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
}

function getMotoricAreaScore(sections: CompactSection[]) {
	const practiceCount = sections
		.filter((section) => section.type === 'motoric')
		.reduce((total, section) => total + section.practiceAreas.length, 0);

	return practiceCount > 0
		? ({ area: 'motorik-fisik', score: practiceCount, title: 'Motorik fisik' } satisfies AreaScore)
		: null;
}

function getPrimaryAreas(observationScores: AreaScore[], motoricScore: AreaScore | null) {
	const candidates = [...observationScores];
	if (motoricScore && candidates.length < 2) candidates.push(motoricScore);

	return dedupeAreas(candidates.map((candidate) => candidate.area)).slice(0, 2);
}

function getSupportingAreas(
	observationScores: AreaScore[],
	motoricScore: AreaScore | null,
	primaryAreas: ScreeningKnowledgeArea[]
) {
	const candidates = [
		...observationScores.map((candidate) => candidate.area),
		...(motoricScore ? [motoricScore.area] : [])
	].filter((area) => !primaryAreas.includes(area));

	return dedupeAreas(candidates).slice(0, 2);
}

function getNotableIndicators(sections: CompactSection[]) {
	return sections
		.filter((section) => section.type === 'observation')
		.sort((a, b) => b.summary.yes - a.summary.yes)
		.flatMap((section) =>
			section.observedIndicators.map((item) => `${getSafeSectionTitle(section)}: ${item.text}`)
		)
		.slice(0, 5);
}

function getMotoricStrengths(sections: CompactSection[]) {
	return sections
		.filter((section) => section.type === 'motoric')
		.flatMap((section) => section.successfulTasks.map((item) => `${section.title}: ${item.text}`))
		.slice(0, 3);
}

function getMotoricPracticeAreas(sections: CompactSection[]) {
	return sections
		.filter((section) => section.type === 'motoric')
		.flatMap((section) => section.practiceAreas.map((item) => `${section.title}: ${item.text}`))
		.slice(0, 4);
}

function getConfidenceHint(
	input: ScreeningAiInput,
	observationScores: AreaScore[]
): ScreeningAnalysisResult['levelKeyakinan'] {
	const observed = input.summary.overall.observed;
	const unobserved = input.summary.overall.unobserved;
	const observationYes = observationScores.reduce((total, area) => total + area.score, 0);
	const topScore = observationScores[0]?.score ?? 0;
	const dominant = observationYes > 0 && topScore / observationYes >= 0.6;

	if (observed < 3 || observationYes === 0) return 'Rendah';
	if (unobserved > observed || !dominant) return 'Sedang';
	if (observed >= 8 && topScore >= 3) return 'Tinggi';
	return 'Sedang';
}

function getConfidenceReason(
	input: ScreeningAiInput,
	observationScores: AreaScore[],
	confidenceHint: ScreeningAnalysisResult['levelKeyakinan']
) {
	const observed = input.summary.overall.observed;
	const unobserved = input.summary.overall.unobserved;
	const topArea = observationScores[0];

	if (confidenceHint === 'Rendah') {
		return 'Data teramati masih terbatas atau indikator hambatan belum tampak dominan.';
	}
	if (unobserved > observed) {
		return 'Masih banyak item belum diamati, sehingga keyakinan tidak dinaikkan.';
	}
	if (!topArea) return 'Pola indikator belum cukup jelas untuk area spesifik.';
	return `Pola paling menonjol berada pada ${topArea.area} dengan ${topArea.score} indikator.`;
}

function dedupeAreas(areas: ScreeningKnowledgeArea[]) {
	return [...new Set(areas)];
}

function getSafeSectionTitle(section: CompactSection) {
	return section.id === 'autisme' ? 'Komunikasi sosial dan perilaku berulang' : section.title;
}
