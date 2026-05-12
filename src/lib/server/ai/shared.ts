import type {
	ScreeningAnalysisResult,
	ScreeningDraftPayload,
	ScreeningParentSummary
} from '$lib/screening/types';

export const DISCLAIMER =
	'Hasil ini adalah dukungan screening awal, bukan diagnosis medis/psikologis. Keputusan lanjutan perlu dikonfirmasi guru pendamping, psikolog, dokter, atau tenaga ahli terkait.';

export const RATE_LIMIT_MESSAGE =
	'Layanan AI sedang membatasi request atau kuota sedang habis. Coba lagi beberapa saat lagi.';

export type AiAnalysisResponse = {
	analysis: ScreeningAnalysisResult;
	parentSummary: ScreeningParentSummary;
};

export type AnalyzeOptions = {
	screeningId?: string;
};

export type ProviderErrorDetails = {
	type: string;
	message: string;
};

export class AiConfigurationError extends Error {
	constructor(message = 'Provider AI belum dikonfigurasi') {
		super(message);
		this.name = 'AiConfigurationError';
	}
}

export class AiProviderError extends Error {
	constructor(message = 'Gagal memproses analisis AI') {
		super(message);
		this.name = 'AiProviderError';
	}
}

export function buildPrompt(payload: ScreeningDraftPayload) {
	const compactSections = [...payload.sections.observation, ...payload.sections.motoric].map(
		(section) => ({
			id: section.id,
			title: section.title,
			note: section.note,
			summary: section.summary,
			positiveItems: section.items
				.filter((item) => item.response === 'yes')
				.map((item) => item.text),
			negativeItems: section.items
				.filter((item) => item.response === 'no')
				.map((item) => item.text),
			unobservedItems: section.items
				.filter((item) => item.response === 'unobserved')
				.map((item) => item.text)
		})
	);

	return `
Anda adalah asisten AI untuk membantu guru SLB menyusun ringkasan screening awal siswa berdasarkan checklist observasi.

PERAN DAN BATASAN:
- Anda hanya membantu merangkum data screening awal.
- Anda bukan dokter, psikolog, psikiater, atau tenaga diagnosis klinis.
- Jangan memberi diagnosis medis/psikologis.
- Jangan menyatakan anak "mengalami", "menderita", "pasti", atau "terdiagnosis" kondisi tertentu.
- Gunakan istilah aman seperti "kecenderungan awal", "area perhatian", "indikasi dari checklist", atau "perlu pengamatan lanjutan".
- Jangan menyarankan obat, terapi klinis spesifik, atau tindakan medis.
- Jangan membuat asumsi di luar data yang diberikan.
- Jika data belum cukup, nyatakan bahwa hasil belum dapat disimpulkan dengan kuat.

ATURAN INTERPRETASI:
- Item "yes" berarti indikator tampak saat observasi.
- Item "no" berarti indikator tidak tampak saat observasi, bukan bukti bahwa anak pasti tidak memiliki kebutuhan tertentu.
- Item "unobserved" berarti belum diamati dan tidak boleh dipakai sebagai dasar kesimpulan.
- Jika jumlah observed rendah, gunakan levelKeyakinan "Rendah".
- Jika indikator tersebar di banyak kategori tanpa pola dominan, gunakan levelKeyakinan maksimal "Sedang".
- Gunakan levelKeyakinan "Tinggi" hanya jika pola indikator konsisten, jumlah data cukup, dan kategori perhatian jelas.
- Jika tidak ada indikator kuat, gunakan kecenderunganAwal "TIDAK_TERINDIKASI" dan tetap berikan saran observasi ringan.
- Rekomendasi harus praktis untuk guru dan orang tua, bukan istilah klinis yang berat.

DISCLAIMER WAJIB:
Sertakan disclaimer persis:
"${DISCLAIMER}"

DATA SCREENING:

Identitas siswa:
${JSON.stringify(payload.student, null, 2)}

Ringkasan hasil:
${JSON.stringify(payload.summary, null, 2)}

Kategori terindikasi dari sistem:
${JSON.stringify(payload.indicatedCategories, null, 2)}

Detail checklist observasi:
${JSON.stringify(compactSections, null, 2)}

TUGAS:
Buat analisis yang:
1. Ringkas dan mudah dipahami guru.
2. Tidak menghakimi anak.
3. Tidak memberi diagnosis.
4. Menjelaskan area perhatian berdasarkan indikator yang tampak.
5. Memberi rekomendasi pembelajaran yang realistis di kelas.
6. Memberi ringkasan ramah orang tua dengan bahasa sederhana.
7. Menyebutkan asesmen lanjutan hanya sebagai saran konfirmasi oleh pihak berwenang.

BATAS OUTPUT:
- Balas hanya JSON valid.
- Jangan pakai markdown.
- Jangan menambahkan teks di luar JSON.
- Semua array maksimal 5 item.
- Setiap item array maksimal 140 karakter.
- "kesimpulanSederhana" maksimal 120 karakter.
- "kalimatDukungan" harus positif, tidak menyalahkan anak/orang tua.
- Jika data kurang, isi rekomendasi dengan observasi lanjutan dan strategi pembelajaran umum.
`;
}

export function parseJsonObjectResponse(content: string): AiAnalysisResponse {
	const jsonText = content.match(/\{[\s\S]*\}/)?.[0];
	if (!jsonText) throw new AiProviderError('Output AI bukan JSON');

	let parsed: unknown;
	try {
		parsed = JSON.parse(jsonText);
	} catch {
		throw new AiProviderError('Output AI gagal diparse sebagai JSON');
	}

	return validateAiResponse(parsed);
}

export function validateAiResponse(value: unknown): AiAnalysisResponse {
	if (!value || typeof value !== 'object')
		throw new AiProviderError('Struktur output AI tidak valid');
	const root = value as Partial<AiAnalysisResponse>;
	const analysis = root.analysis;
	const parentSummary = root.parentSummary;

	if (!analysis || !parentSummary) {
		throw new AiProviderError('Output AI wajib memiliki analysis dan parentSummary');
	}

	return {
		analysis: {
			disclaimer: DISCLAIMER,
			kecenderunganAwal: asString(analysis.kecenderunganAwal, 'Belum dapat disimpulkan'),
			kategoriPerhatian: normalizeCategoryLabels(asStringArray(analysis.kategoriPerhatian)),
			levelKeyakinan: asConfidence(analysis.levelKeyakinan),
			areaPerhatian: asStringArray(analysis.areaPerhatian),
			indikatorMenonjol: asStringArray(analysis.indikatorMenonjol),
			rekomendasiPembelajaran: {
				pendekatanKomunikasi: asStringArray(analysis.rekomendasiPembelajaran?.pendekatanKomunikasi),
				metodeBelajar: asStringArray(analysis.rekomendasiPembelajaran?.metodeBelajar),
				strukturPembelajaran: asStringArray(analysis.rekomendasiPembelajaran?.strukturPembelajaran),
				pendampingan: asStringArray(analysis.rekomendasiPembelajaran?.pendampingan),
				lingkunganBelajar: asStringArray(analysis.rekomendasiPembelajaran?.lingkunganBelajar),
				contohAktivitas: asStringArray(analysis.rekomendasiPembelajaran?.contohAktivitas),
				catatanKhusus: asString(
					analysis.rekomendasiPembelajaran?.catatanKhusus,
					'Tinjau hasil bersama tenaga ahli bila diperlukan.'
				)
			},
			rekomendasiAsesmenLanjutan: asStringArray(analysis.rekomendasiAsesmenLanjutan),
			saranPenempatanAwal: asString(
				analysis.saranPenempatanAwal,
				'Gunakan hasil ini sebagai bahan diskusi awal bersama tim sekolah.'
			)
		},
		parentSummary: {
			disclaimer: DISCLAIMER,
			kesimpulanSederhana: asString(
				parentSummary.kesimpulanSederhana,
				'Screening awal perlu ditinjau bersama guru pendamping.'
			),
			saranDiRumah: asStringArray(parentSummary.saranDiRumah),
			kalimatDukungan: asString(
				parentSummary.kalimatDukungan,
				'Pendampingan bertahap dan konsisten dapat membantu perkembangan anak.'
			)
		}
	};
}

export function truncateLogText(value: unknown) {
	if (typeof value !== 'string') return undefined;
	return value.length > 200 ? `${value.slice(0, 200)}...` : value;
}

function asString(value: unknown, fallback: string) {
	return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function asStringArray(value: unknown) {
	if (!Array.isArray(value)) return [];
	return value.filter((item): item is string => typeof item === 'string' && Boolean(item.trim()));
}

function normalizeCategoryLabels(values: string[]) {
	return values.map((value) =>
		value.trim().toLowerCase() === 'autisme'
			? 'Komunikasi sosial dan perilaku berulang'
			: value
	);
}

function asConfidence(value: unknown): ScreeningAnalysisResult['levelKeyakinan'] {
	return value === 'Tinggi' || value === 'Sedang' || value === 'Rendah' ? value : 'Rendah';
}
