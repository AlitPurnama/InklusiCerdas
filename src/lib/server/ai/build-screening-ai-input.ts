import type {
	IndicatedCategory,
	ScreeningDraftPayload,
	SerializedScreeningSection
} from '$lib/screening/types';

type AiSectionType = 'observation' | 'motoric';

type CompactObservationSection = {
	type: 'observation';
	id: string;
	title: string;
	summary: SerializedScreeningSection['summary'];
	responseMeaning: {
		yes: 'indikator hambatan tampak';
		no: 'indikator tidak tampak saat observasi';
		unobserved: 'belum diamati';
	};
	observedIndicators: CompactItem[];
	notObservedIndicators: CompactItem[];
	unobservedCount: number;
};

type CompactMotoricSection = {
	type: 'motoric';
	id: string;
	title: string;
	summary: SerializedScreeningSection['summary'];
	responseMeaning: {
		yes: 'tugas berhasil dilakukan';
		no: 'tugas belum berhasil dilakukan / area latihan';
		unobserved: 'belum diamati';
	};
	successfulTasks: CompactItem[];
	practiceAreas: CompactItem[];
	unobservedCount: number;
};

type CompactItem = {
	id: string;
	text: string;
};

type CompactIndicatedCategory =
	| {
			type: 'observation';
			id: string;
			title: string;
			observedIndicatorCount: number;
			notObservedIndicatorCount: number;
	  }
	| {
			type: 'motoric';
			id: string;
			title: string;
			successfulTaskCount: number;
			practiceAreaCount: number;
	  };

export type ScreeningAiInput = {
	schemaVersion: 'inklusicerdas.screening.ai-input.v1';
	studentContext: {
		ageMonths?: number;
		ageYears?: number;
		gender?: string;
		schoolYear?: string;
		screeningDate?: string;
	};
	summary: ScreeningDraftPayload['summary'];
	indicatedCategories: CompactIndicatedCategory[];
	sections: Array<CompactObservationSection | CompactMotoricSection>;
};

export function buildScreeningAiInput(payload: ScreeningDraftPayload): ScreeningAiInput {
	const ageMonths = calculateAgeMonths(payload.student.birthDate, payload.student.screeningDate);

	return {
		schemaVersion: 'inklusicerdas.screening.ai-input.v1',
		studentContext: removeUndefined({
			ageMonths: ageMonths ?? undefined,
			ageYears: ageMonths === null ? undefined : Math.floor(ageMonths / 12),
			gender: emptyToUndefined(payload.student.gender),
			schoolYear: emptyToUndefined(payload.student.schoolYear),
			screeningDate: emptyToUndefined(payload.student.screeningDate)
		}),
		summary: payload.summary,
		indicatedCategories: payload.indicatedCategories.map(buildCompactCategory),
		sections: [
			...payload.sections.observation.map((section) => buildCompactSection(section, 'observation')),
			...payload.sections.motoric.map((section) => buildCompactSection(section, 'motoric'))
		]
	};
}

function buildCompactCategory(category: IndicatedCategory): CompactIndicatedCategory {
	if (category.id.startsWith('motorik-')) {
		return {
			type: 'motoric',
			id: category.id,
			title: category.title,
			successfulTaskCount: category.yesCount,
			practiceAreaCount: category.noCount
		};
	}

	return {
		type: 'observation',
		id: category.id,
		title: category.title,
		observedIndicatorCount: category.yesCount,
		notObservedIndicatorCount: category.noCount
	};
}

function buildCompactSection(section: SerializedScreeningSection, type: AiSectionType) {
	if (type === 'observation') {
		return {
			type,
			id: section.id,
			title: section.title,
			summary: section.summary,
			responseMeaning: {
				yes: 'indikator hambatan tampak',
				no: 'indikator tidak tampak saat observasi',
				unobserved: 'belum diamati'
			},
			observedIndicators: getItemsByResponse(section, 'yes'),
			notObservedIndicators: getItemsByResponse(section, 'no'),
			unobservedCount: section.summary.unobserved
		} satisfies CompactObservationSection;
	}

	return {
		type,
		id: section.id,
		title: section.title,
		summary: section.summary,
		responseMeaning: {
			yes: 'tugas berhasil dilakukan',
			no: 'tugas belum berhasil dilakukan / area latihan',
			unobserved: 'belum diamati'
		},
		successfulTasks: getItemsByResponse(section, 'yes'),
		practiceAreas: getItemsByResponse(section, 'no'),
		unobservedCount: section.summary.unobserved
	} satisfies CompactMotoricSection;
}

function getItemsByResponse(
	section: SerializedScreeningSection,
	response: SerializedScreeningSection['items'][number]['response']
) {
	return section.items
		.filter((item) => item.response === response)
		.map((item) => ({ id: item.id, text: item.text }));
}

function calculateAgeMonths(birthDate: string, screeningDate: string) {
	const birth = parseDateOnly(birthDate);
	const reference = parseDateOnly(screeningDate) ?? new Date();
	if (!birth) return null;

	const monthDiff =
		(reference.getFullYear() - birth.getFullYear()) * 12 +
		(reference.getMonth() - birth.getMonth());
	return Math.max(0, monthDiff - (reference.getDate() < birth.getDate() ? 1 : 0));
}

function parseDateOnly(value: string) {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
	const date = new Date(`${value}T00:00:00`);
	return Number.isNaN(date.getTime()) ? null : date;
}

function emptyToUndefined(value: string) {
	const trimmed = value.trim();
	return trimmed || undefined;
}

function removeUndefined<T extends Record<string, unknown>>(value: T) {
	return Object.fromEntries(
		Object.entries(value).filter(([, entryValue]) => entryValue !== undefined)
	) as Partial<T>;
}
