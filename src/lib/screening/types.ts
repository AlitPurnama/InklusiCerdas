export type ScreeningResponse = 'yes' | 'no' | 'unobserved';

export type ScreeningDbStatus = 'DRAFT' | 'READY' | 'ANALYZED';

export type StudentIdentity = {
	registrationNumber: string;
	name: string;
	birthPlace: string;
	birthDate: string;
	gender: string;
	address: string;
	guardianName: string;
	schoolYear: string;
	screeningDate: string;
};

export type ScreeningSummaryCounts = {
	total: number;
	yes: number;
	no: number;
	unobserved: number;
	observed: number;
};

export type ScreeningSummary = {
	overall: ScreeningSummaryCounts;
	observation: ScreeningSummaryCounts;
	motoric: ScreeningSummaryCounts;
	identityComplete: boolean;
	readyForAnalysis: boolean;
};

export type SerializedScreeningItem = {
	id: string;
	text: string;
	response: ScreeningResponse;
	responseLabel: string;
};

export type SerializedScreeningSection = {
	id: string;
	title: string;
	note: string;
	summary: Pick<ScreeningSummaryCounts, 'yes' | 'no' | 'unobserved'>;
	items: SerializedScreeningItem[];
};

export type IndicatedCategory = {
	id: string;
	title: string;
	yesCount: number;
	noCount: number;
	unobservedCount: number;
};

export type ScreeningDraftPayload = {
	schemaVersion: 'inklusicerdas.screening.v1';
	exportedAt: string;
	student: StudentIdentity;
	summary: ScreeningSummary;
	raw: {
		responses: Record<string, ScreeningResponse>;
		notes: Record<string, string>;
	};
	sections: {
		observation: SerializedScreeningSection[];
		motoric: SerializedScreeningSection[];
	};
	indicatedCategories: IndicatedCategory[];
};

export type ScreeningListItem = {
	id: string;
	name: string;
	screeningId: string;
	age: string;
	updatedAt: string;
	status: 'draft' | 'ready' | 'selesai';
	dbStatus: ScreeningDbStatus;
	actionLabel?: string;
	actionHref?: string;
};

export type ScreeningAnalysisResult = {
	disclaimer: string;
	kecenderunganAwal: string;
	kategoriPerhatian: string[];
	levelKeyakinan: 'Rendah' | 'Sedang' | 'Tinggi';
	areaPerhatian: string[];
	indikatorMenonjol: string[];
	rekomendasiPembelajaran: {
		pendekatanKomunikasi: string[];
		metodeBelajar: string[];
		strukturPembelajaran: string[];
		pendampingan: string[];
		lingkunganBelajar: string[];
		contohAktivitas: string[];
		catatanKhusus: string;
	};
	rekomendasiAsesmenLanjutan: string[];
	saranPenempatanAwal: string;
};

export type ScreeningParentSummary = {
	disclaimer: string;
	kesimpulanSederhana: string;
	saranDiRumah: string[];
	kalimatDukungan: string;
};
