import { DISCLAIMER } from '$lib/server/ai/shared';
import type { KnowledgeRecommendationResult } from './knowledge-recommender';
import type { ScreeningInterpreterResult } from './screening-interpreter';

export type ReportWriterInput = {
	interpreterResult: ScreeningInterpreterResult;
	recommendedKnowledge: KnowledgeRecommendationResult;
};

export function buildReportWriterInput(
	interpreterResult: ScreeningInterpreterResult,
	recommendedKnowledge: KnowledgeRecommendationResult
): ReportWriterInput {
	return {
		interpreterResult,
		recommendedKnowledge
	};
}

export function buildReportWriterPrompt(input: ReportWriterInput) {
	return `
Anda adalah Report Writer Agent untuk aplikasi screening awal pendidikan inklusif.

Gunakan hanya AGENT_INPUT. Jangan minta atau pakai data pribadi siswa.
Tulis hasil ringkas, praktis, non-diagnosis, dan ramah orang tua.

WAJIB:
- Jawab hanya JSON valid.
- Jangan markdown.
- Jangan diagnosis medis/psikologis.
- Jangan menyebut anak autis.
- Untuk area terkait autisme, gunakan "area komunikasi sosial dan perilaku berulang".
- Jangan menyatakan anak "menderita", "pasti", "terdiagnosis", atau "mengalami" kondisi klinis.
- Gunakan "kecenderungan awal", "indikasi awal", "area perhatian", "perlu observasi lanjutan".
- Motorik yes adalah tugas berhasil, bukan hambatan.
- Motorik no adalah area latihan.
- Sertakan disclaimer persis: "${DISCLAIMER}"

AGENT_INPUT:
${JSON.stringify(input)}

BATAS OUTPUT:
- Bentuk wajib: {"analysis": ScreeningAnalysisResult, "parentSummary": ScreeningParentSummary}
- Semua array maksimal 3 item, kecuali indikatorMenonjol maksimal 5.
- Setiap item maksimal 120 karakter.
- kesimpulanSederhana maksimal 120 karakter.
- kalimatDukungan positif, tidak menyalahkan anak/orang tua.
- levelKeyakinan harus mengikuti interpreterResult.confidenceHint.
`;
}
