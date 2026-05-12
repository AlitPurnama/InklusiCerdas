import PDFDocument from 'pdfkit';
import type {
	ScreeningAnalysisResult,
	ScreeningDraftPayload,
	ScreeningParentSummary,
	SerializedScreeningItem,
	SerializedScreeningSection
} from '$lib/screening/types';

type ReportScreening = {
	id: string;
	status: string;
	name: string | null;
	gender: string | null;
	schoolYear: string | null;
	screeningDate: string | null;
	rawPayload: ScreeningDraftPayload;
	analysisResult: ScreeningAnalysisResult | null;
	parentSummary: ScreeningParentSummary | null;
};

type ReportContext = {
	shortId: string;
	studentName: string;
	screeningNumber: string;
	screeningDate: string;
	schoolYear: string;
	gender: string;
	statusLabel: string;
	printedAt: string;
	analysis: ScreeningAnalysisResult;
	parentSummary: ScreeningParentSummary;
	payload: ScreeningDraftPayload;
};

type AreaDetail = {
	id: string;
	name: string;
	indicators: string[];
	learningMeaning: string;
	nextObservations: string[];
};

type ChecklistRow = {
	area: string;
	yes: number;
	no: number;
	unobserved: number;
};

type TableColumn<T> = {
	label: string;
	width: number;
	value: (row: T) => string;
	align?: 'left' | 'center' | 'right';
};

const PAGE_MARGIN = 42;
const CONTENT_WIDTH = 595.28 - PAGE_MARGIN * 2;
const PAGE_BOTTOM = 841.89 - PAGE_MARGIN;
const BORDER = '#B8C0CC';
const INK = '#1F2933';
const MUTED = '#4B5563';
const SOFT = '#EEF2F6';
const ACCENT = '#244C66';
const DISCLAIMER =
	'Hasil ini merupakan dukungan screening awal, bukan diagnosis medis atau psikologis.';

export async function generateScreeningReportPdf(screening: ReportScreening) {
	if (!screening.analysisResult || !screening.parentSummary) {
		throw new Error('SCREENING_NOT_ANALYZED');
	}

	const context = buildReportContext(screening, screening.analysisResult, screening.parentSummary);
	const doc = new PDFDocument({
		size: 'A4',
		margin: PAGE_MARGIN,
		info: {
			Title: `Laporan Screening ${context.shortId}`,
			Author: 'InklusiCerdas'
		}
	});

	const chunks: Buffer[] = [];
	const complete = new Promise<Buffer>((resolve, reject) => {
		doc.on('data', (chunk: Buffer) => chunks.push(chunk));
		doc.on('end', () => resolve(Buffer.concat(chunks)));
		doc.on('error', reject);
	});

	renderReport(doc, context);
	doc.end();

	return complete;
}

function buildReportContext(
	screening: ReportScreening,
	analysis: ScreeningAnalysisResult,
	parentSummary: ScreeningParentSummary
): ReportContext {
	const shortId = screening.id.slice(0, 8).toUpperCase();

	return {
		shortId,
		studentName: getSafeStudentLabel(screening.name, shortId),
		screeningNumber: `Screening #${shortId}`,
		screeningDate: formatInputDate(screening.screeningDate) || 'Belum dicatat',
		schoolYear: cleanText(screening.schoolYear, 'Belum dicatat'),
		gender: cleanText(screening.gender, 'Belum dicatat'),
		statusLabel: screening.status === 'ANALYZED' ? 'Sudah Dianalisis' : 'Belum Dianalisis',
		printedAt: formatDateTime(new Date()),
		analysis,
		parentSummary,
		payload: screening.rawPayload
	};
}

function renderReport(doc: PDFKit.PDFDocument, context: ReportContext) {
	renderHeader(doc, context);
	renderIdentity(doc, context);
	renderResultSummary(doc, context);
	renderAreaAttentionTable(doc, buildAreaDetails(context.analysis, context.payload));
	renderChecklistTable(doc, buildChecklistRows(context.payload));
	renderTeacherRecommendations(doc, context.analysis);
	renderParentSummary(doc, context.parentSummary);
	renderFollowUp(doc, context.analysis);
	renderManualNotes(doc);
}

function renderHeader(doc: PDFKit.PDFDocument, context: ReportContext) {
	doc
		.font('Helvetica-Bold')
		.fontSize(15)
		.fillColor(ACCENT)
		.text('LAPORAN HASIL SCREENING AWAL', PAGE_MARGIN, PAGE_MARGIN, {
			width: CONTENT_WIDTH,
			align: 'center'
		});
	doc
		.moveDown(0.25)
		.font('Helvetica')
		.fontSize(9.5)
		.fillColor(MUTED)
		.text('InklusiCerdas - Sistem Pendukung Screening Awal PMB SLB', {
			width: CONTENT_WIDTH,
			align: 'center'
		});
	doc
		.moveDown(0.45)
		.fontSize(8.5)
		.text(`${context.screeningNumber} | Tanggal cetak: ${context.printedAt}`, {
			width: CONTENT_WIDTH,
			align: 'center'
		});
	doc.moveDown(0.8);
	doc
		.moveTo(PAGE_MARGIN, doc.y)
		.lineTo(PAGE_MARGIN + CONTENT_WIDTH, doc.y)
		.strokeColor(BORDER)
		.stroke();
	doc.moveDown(0.8);
}

function renderIdentity(doc: PDFKit.PDFDocument, context: ReportContext) {
	sectionTitle(doc, 'Identitas Screening');
	const rows = [
		['Inisial siswa', context.studentName],
		['Nomor screening', context.screeningNumber],
		['Tanggal screening', context.screeningDate],
		['Tahun ajaran', context.schoolYear],
		['Jenis kelamin', context.gender],
		['Status analisis', context.statusLabel]
	];

	twoColumnList(doc, rows);
}

function renderResultSummary(doc: PDFKit.PDFDocument, context: ReportContext) {
	sectionTitle(doc, 'Ringkasan Hasil');
	twoColumnList(doc, [
		['Kecenderungan screening awal', cleanText(context.analysis.kecenderunganAwal)],
		['Level keyakinan', cleanText(context.analysis.levelKeyakinan)],
		['Alasan level keyakinan', getConfidenceReason(context.analysis, context.payload)]
	]);
	callout(doc, DISCLAIMER);
}

function renderAreaAttentionTable(doc: PDFKit.PDFDocument, areas: AreaDetail[]) {
	sectionTitle(doc, 'Area Perhatian Utama');

	const rows =
		areas.length > 0
			? areas
			: [
					{
						id: 'umum',
						name: 'Observasi Umum',
						indicators: ['Belum ada area utama yang cukup spesifik.'],
						learningMeaning:
							'Gunakan observasi lanjutan untuk mengenali dukungan belajar yang paling membantu.',
						nextObservations: [
							'Amati respons anak pada instruksi satu langkah.',
							'Catat bantuan yang membuat anak lebih mandiri.'
						]
					}
				];

	table(doc, rows.slice(0, 3), [
		{ label: 'Area', width: 82, value: (row) => row.name },
		{
			label: 'Indikator dari Screening',
			width: 142,
			value: (row) =>
				formatBulletText(row.indicators.slice(0, 3), [
					'Belum ada indikator spesifik yang cukup kuat.'
				])
		},
		{
			label: 'Makna untuk Pembelajaran',
			width: 146,
			value: (row) => limitSentences(row.learningMeaning, 2)
		},
		{
			label: 'Observasi Lanjutan',
			width: CONTENT_WIDTH - 82 - 142 - 146,
			value: (row) =>
				formatBulletText(row.nextObservations.slice(0, 2), [
					'Amati respons anak dalam instruksi satu langkah dan kegiatan kelas.'
				])
		}
	]);
	doc.y += 8;
}

function renderChecklistTable(doc: PDFKit.PDFDocument, rows: ChecklistRow[]) {
	sectionTitle(doc, 'Ringkasan Checklist');
	table(doc, rows, [
		{ label: 'Area', width: 202, value: (row) => row.area },
		{
			label: 'Tampak / Berhasil',
			width: 100,
			value: (row) => String(row.yes),
			align: 'center'
		},
		{
			label: 'Tidak Tampak / Perlu Latihan',
			width: 138,
			value: (row) => String(row.no),
			align: 'center'
		},
		{
			label: 'Belum Diobservasi',
			width: CONTENT_WIDTH - 202 - 100 - 138,
			value: (row) => String(row.unobserved),
			align: 'center'
		}
	]);
}

function renderTeacherRecommendations(doc: PDFKit.PDFDocument, analysis: ScreeningAnalysisResult) {
	sectionTitle(doc, 'Rekomendasi Awal untuk Guru');
	const prioritySteps = getPrioritySteps(analysis);
	const classroomRecommendations = getClassroomRecommendations(analysis, prioritySteps);

	subTitle(doc, 'Prioritas 3 Langkah Awal');
	numberedList(doc, prioritySteps, [
		'Gunakan instruksi satu langkah dengan contoh langsung.',
		'Catat respons anak saat transisi kegiatan selama satu minggu.',
		'Latih satu keterampilan secara bertahap dan pantau bantuan yang efektif.'
	]);

	if (classroomRecommendations.length) {
		subTitle(doc, 'Rekomendasi Kelas Ringkas');
		bulletList(doc, classroomRecommendations);
	}
}

function renderParentSummary(doc: PDFKit.PDFDocument, parentSummary: ScreeningParentSummary) {
	sectionTitle(doc, 'Ringkasan untuk Orang Tua');
	twoColumnList(doc, [
		['Kesimpulan sederhana', cleanText(parentSummary.kesimpulanSederhana)],
		['Kalimat dukungan', cleanText(parentSummary.kalimatDukungan)]
	]);

	subTitle(doc, 'Saran di Rumah');
	bulletList(doc, dedupeText(parentSummary.saranDiRumah).slice(0, 3), [
		'Gunakan rutinitas harian yang konsisten dan mudah dipahami.',
		'Berikan pujian pada usaha anak dan catat bantuan yang efektif.'
	]);
}

function renderFollowUp(doc: PDFKit.PDFDocument, analysis: ScreeningAnalysisResult) {
	sectionTitle(doc, 'Tindak Lanjut');
	bulletList(doc, dedupeText([...analysis.rekomendasiAsesmenLanjutan]).slice(0, 4), [
		'Lakukan observasi lanjutan di kelas dalam beberapa situasi kegiatan.',
		'Diskusikan hasil dengan guru pendamping atau tenaga ahli bila diperlukan.',
		'Keputusan final tidak ditentukan oleh sistem dan perlu ditinjau oleh pihak sekolah.'
	]);

	const placement = cleanText(analysis.saranPenempatanAwal, '');
	if (placement) {
		callout(doc, `Catatan awal: ${placement}`);
	}
}

function renderManualNotes(doc: PDFKit.PDFDocument) {
	ensureSpace(doc, 170);
	sectionTitle(doc, 'Catatan dan Tanda Tangan Manual');
	signatureField(doc, 'Catatan Guru:', 2);
	signatureField(doc, 'Disusun/Ditinjau oleh:', 1);
	signatureField(doc, 'Tanggal:', 1);
}

function sectionTitle(doc: PDFKit.PDFDocument, title: string) {
	ensureSpace(doc, 46);
	doc.moveDown(0.55);
	doc.font('Helvetica-Bold').fontSize(11).fillColor(ACCENT).text(title, PAGE_MARGIN, doc.y);
	doc.moveDown(0.55);
}

function subTitle(doc: PDFKit.PDFDocument, title: string) {
	ensureSpace(doc, 28);
	doc.font('Helvetica-Bold').fontSize(9.5).fillColor(INK).text(title, PAGE_MARGIN, doc.y);
	doc.moveDown(0.4);
}

function twoColumnList(doc: PDFKit.PDFDocument, rows: string[][]) {
	const labelWidth = 145;
	const valueWidth = CONTENT_WIDTH - labelWidth;
	rows
		.filter(([, value]) => Boolean(value))
		.forEach(([label, value]) => {
			const cleanValue = cleanText(value);
			const rowHeight = Math.max(
				doc
					.font('Helvetica')
					.fontSize(9)
					.heightOfString(cleanValue, { width: valueWidth - 8, lineGap: 3 }),
				13
			);
			ensureSpace(doc, rowHeight + 11);
			const y = doc.y;
			doc
				.font('Helvetica-Bold')
				.fontSize(8.8)
				.fillColor(INK)
				.text(label, PAGE_MARGIN, y, {
					width: labelWidth - 10
				});
			doc
				.font('Helvetica')
				.fontSize(9)
				.fillColor(MUTED)
				.text(cleanValue, PAGE_MARGIN + labelWidth, y, {
					width: valueWidth,
					lineGap: 3
				});
			doc.y = y + rowHeight + 8;
		});
	doc.moveDown(0.35);
}

function callout(doc: PDFKit.PDFDocument, text: string) {
	const cleanValue = cleanText(text);
	const height = doc
		.font('Helvetica')
		.fontSize(8.8)
		.heightOfString(cleanValue, {
			width: CONTENT_WIDTH - 20,
			lineGap: 3
		});
	ensureSpace(doc, height + 22);
	const y = doc.y;
	doc.rect(PAGE_MARGIN, y, CONTENT_WIDTH, height + 16).fillAndStroke('#F8FAFC', BORDER);
	doc
		.fillColor(INK)
		.font('Helvetica')
		.fontSize(8.8)
		.text(cleanValue, PAGE_MARGIN + 10, y + 8, {
			width: CONTENT_WIDTH - 20,
			lineGap: 3
		});
	doc.y = y + height + 24;
}

function formatBulletText(values: string[], fallback: string[]) {
	const items = values.length ? values : fallback;
	return items.map((item) => `- ${cleanText(item)}`).join('\n');
}

function limitSentences(value: string, maxSentences: number) {
	const cleanValue = cleanText(value);
	const sentences = cleanValue.match(/[^.!?]+[.!?]+|[^.!?]+$/g);
	if (!sentences) return cleanValue;

	return sentences
		.map((sentence) => sentence.trim())
		.filter(Boolean)
		.slice(0, maxSentences)
		.join(' ');
}

function signatureField(doc: PDFKit.PDFDocument, label: string, lineCount: number) {
	const lineWidth = 330;
	const fieldHeight = 22 + lineCount * 20 + 18;
	ensureSpace(doc, fieldHeight);

	doc.font('Helvetica-Bold').fontSize(9).fillColor(INK).text(label, PAGE_MARGIN, doc.y);
	doc.y += 14;

	for (let i = 0; i < lineCount; i += 1) {
		doc
			.moveTo(PAGE_MARGIN, doc.y + 10)
			.lineTo(PAGE_MARGIN + lineWidth, doc.y + 10)
			.strokeColor(BORDER)
			.lineWidth(0.6)
			.stroke();
		doc.y += 20;
	}

	doc.y += 18;
}

function table<T>(doc: PDFKit.PDFDocument, rows: T[], columns: TableColumn<T>[]) {
	renderTableHeader(doc, columns);

	rows.forEach((row) => {
		const rowHeight = getTableRowHeight(doc, row, columns);
		if (doc.y + rowHeight > PAGE_BOTTOM) {
			doc.addPage();
			renderTableHeader(doc, columns);
		}
		const y = doc.y;
		let x = PAGE_MARGIN;

		columns.forEach((column) => {
			doc.rect(x, y, column.width, rowHeight).strokeColor(BORDER).lineWidth(0.5).stroke();
			doc
				.font('Helvetica')
				.fontSize(8.2)
				.fillColor(INK)
				.text(cleanText(column.value(row)), x + 7, y + 7, {
					width: column.width - 14,
					align: column.align ?? 'left',
					lineGap: 3
				});
			x += column.width;
		});

		doc.y = y + rowHeight;
	});

	doc.y += 14;
}

function renderTableHeader<T>(doc: PDFKit.PDFDocument, columns: TableColumn<T>[]) {
	ensureSpace(doc, 30);
	const y = doc.y;
	let x = PAGE_MARGIN;
	columns.forEach((column) => {
		doc.rect(x, y, column.width, 26).fillAndStroke(SOFT, BORDER);
		doc
			.font('Helvetica-Bold')
			.fontSize(7.9)
			.fillColor(INK)
			.text(column.label, x + 7, y + 7, {
				width: column.width - 14,
				align: column.align ?? 'left',
				lineGap: 2
			});
		x += column.width;
	});
	doc.y = y + 26;
}

function getTableRowHeight<T>(doc: PDFKit.PDFDocument, row: T, columns: TableColumn<T>[]) {
	const heights = columns.map((column) =>
		doc
			.font('Helvetica')
			.fontSize(8.2)
			.heightOfString(cleanText(column.value(row)), {
				width: column.width - 14,
				lineGap: 3
			})
	);

	return Math.max(...heights, 22) + 14;
}

function bulletList(doc: PDFKit.PDFDocument, values: string[], fallback: string[] = []) {
	const items = values.length ? values : fallback;
	items.forEach((item) => listItem(doc, item, '-'));
	doc.moveDown(0.4);
}

function numberedList(doc: PDFKit.PDFDocument, values: string[], fallback: string[]) {
	const items = values.length ? values : fallback;
	items.forEach((item, index) => listItem(doc, item, `${index + 1}.`));
	doc.moveDown(0.4);
}

function listItem(doc: PDFKit.PDFDocument, value: string, marker: string) {
	const cleanValue = cleanText(value);
	const width = CONTENT_WIDTH - 24;
	const height = doc
		.font('Helvetica')
		.fontSize(8.8)
		.heightOfString(cleanValue, { width, lineGap: 3 });
	ensureSpace(doc, height + 8);
	const y = doc.y;
	doc.font('Helvetica-Bold').fontSize(8.8).fillColor(ACCENT).text(marker, PAGE_MARGIN, y, {
		width: 20
	});
	doc
		.font('Helvetica')
		.fontSize(8.8)
		.fillColor(INK)
		.text(cleanValue, PAGE_MARGIN + 22, y, {
			width,
			lineGap: 3
		});
	doc.y = y + height + 6;
}

function ensureSpace(doc: PDFKit.PDFDocument, neededHeight: number) {
	if (doc.y + neededHeight > PAGE_BOTTOM) {
		doc.addPage();
	}
}

function buildAreaDetails(
	analysis: ScreeningAnalysisResult,
	payload: ScreeningDraftPayload
): AreaDetail[] {
	return getAreaOptions(analysis, payload)
		.slice(0, 3)
		.map((area) => {
			const indicators = getAreaIndicators(area.id, analysis, payload);

			return {
				...area,
				indicators,
				learningMeaning: getLearningMeaning(area.id, indicators, analysis.kecenderunganAwal),
				nextObservations: getNextObservations(area.id)
			};
		});
}

function getAreaOptions(
	analysis: Pick<ScreeningAnalysisResult, 'areaPerhatian' | 'kategoriPerhatian'>,
	payload: ScreeningDraftPayload
) {
	const fromAnalysis = [...analysis.areaPerhatian, ...analysis.kategoriPerhatian]
		.map(toAreaOption)
		.filter((item): item is { id: string; name: string } => Boolean(item));
	const fromPayload = getAreaOptionsFromPayload(payload);

	return dedupeById([...fromAnalysis, ...fromPayload]);
}

function getAreaOptionsFromPayload(payload: ScreeningDraftPayload) {
	const observationAreas = payload.sections.observation
		.filter((section) => section.summary.yes > 0)
		.sort((a, b) => b.summary.yes - a.summary.yes)
		.flatMap((section) => getSectionAreaIds(section.id, 'observation').map(getAreaNameOption));
	const motoricAreas = payload.sections.motoric
		.filter((section) => section.summary.no > 0)
		.sort((a, b) => b.summary.no - a.summary.no)
		.flatMap((section) => getSectionAreaIds(section.id, 'motoric').map(getAreaNameOption));

	return dedupeById([...observationAreas, ...motoricAreas]);
}

function getAreaIndicators(
	areaId: string,
	analysis: ScreeningAnalysisResult,
	payload: ScreeningDraftPayload
) {
	const indicators = getChecklistIndicatorsForArea(areaId, payload);
	const fallback = sanitizeAnalysisIndicators(analysis.indikatorMenonjol, payload);

	return dedupeText([...indicators, ...fallback]).slice(0, 3);
}

function getChecklistIndicatorsForArea(areaId: string, payload: ScreeningDraftPayload) {
	const acceptedAreaIds = areaId === 'fisik' ? ['fisik', 'motorik-fisik'] : [areaId];
	const observationIndicators = payload.sections.observation.flatMap((section) => {
		if (!getSectionAreaIds(section.id, 'observation').some((id) => acceptedAreaIds.includes(id))) {
			return [];
		}
		return getItemsByResponse(section, 'yes').map((item) => trimSentence(item.text));
	});
	const motoricPracticeAreas = payload.sections.motoric.flatMap((section) => {
		if (!getSectionAreaIds(section.id, 'motoric').some((id) => acceptedAreaIds.includes(id))) {
			return [];
		}
		return getItemsByResponse(section, 'no').map(
			(item) => `${getSafeSectionTitle(section)}: ${trimSentence(item.text)}`
		);
	});

	return [...observationIndicators, ...motoricPracticeAreas];
}

function sanitizeAnalysisIndicators(indicators: string[], payload: ScreeningDraftPayload) {
	const successfulMotoricTasks = payload.sections.motoric.flatMap((section) =>
		getItemsByResponse(section, 'yes').map((item) => normalizeText(item.text))
	);

	return dedupeText(indicators)
		.filter((item) => !successfulMotoricTasks.some((task) => normalizeText(item).includes(task)))
		.map((item) => trimSentence(item));
}

function getConfidenceReason(analysis: ScreeningAnalysisResult, payload: ScreeningDraftPayload) {
	const summary = payload.summary.overall;
	const areaCount = getAreaOptionsFromPayload(payload).length;
	const evidenceCount =
		payload.sections.observation.reduce((total, section) => total + section.summary.yes, 0) +
		payload.sections.motoric.reduce((total, section) => total + section.summary.no, 0);
	const mostlyObserved = summary.total > 0 && summary.observed / summary.total >= 0.8;

	if (summary.unobserved > summary.observed) {
		return 'Rendah, karena masih banyak item belum diobservasi sehingga hasil perlu dilengkapi lewat observasi lanjutan.';
	}
	if (mostlyObserved && areaCount > 2) {
		return 'Sedang, karena hampir semua item sudah diamati tetapi pola area perhatian masih bercampur.';
	}
	if (areaCount > 2) {
		return 'Sedang, karena indikator tampak tersebar di beberapa area dan perlu dikonfirmasi lewat observasi lanjutan.';
	}
	if (evidenceCount >= 3) {
		return `${analysis.levelKeyakinan}, karena beberapa indikator tampak pada area utama dan data checklist cukup untuk dukungan awal.`;
	}
	return 'Level ini mempertimbangkan jumlah indikator yang teramati, item yang belum diobservasi, dan konsistensi pola checklist.';
}

function getPrioritySteps(analysis: ScreeningAnalysisResult) {
	const recommendations = analysis.rekomendasiPembelajaran;
	const candidates = [
		...recommendations.pendekatanKomunikasi,
		...recommendations.metodeBelajar,
		...recommendations.strukturPembelajaran,
		...recommendations.lingkunganBelajar,
		...recommendations.contohAktivitas,
		...analysis.rekomendasiAsesmenLanjutan
	]
		.map((item) => trimSentence(item))
		.filter(isSafeClassroomStep);

	return dedupeText(candidates).slice(0, 3);
}

function getClassroomRecommendations(analysis: ScreeningAnalysisResult, prioritySteps: string[]) {
	const recommendations = analysis.rekomendasiPembelajaran;
	const candidates = [
		...recommendations.pendekatanKomunikasi,
		...recommendations.metodeBelajar,
		...recommendations.strukturPembelajaran,
		...recommendations.pendampingan,
		...recommendations.lingkunganBelajar,
		...recommendations.contohAktivitas,
		recommendations.catatanKhusus
	]
		.map((item) => trimSentence(item))
		.filter(isSafeClassroomStep);
	const priorityKeys = prioritySteps.map(normalizeText);

	return dedupeText(candidates)
		.filter((item) => !priorityKeys.includes(normalizeText(item)))
		.slice(0, 5);
}

function buildChecklistRows(payload: ScreeningDraftPayload): ChecklistRow[] {
	return [
		...payload.sections.observation.map((section) => ({
			area: getSafeSectionTitle(section),
			yes: section.summary.yes,
			no: section.summary.no,
			unobserved: section.summary.unobserved
		})),
		...payload.sections.motoric.map((section) => ({
			area: getSafeSectionTitle(section),
			yes: section.summary.yes,
			no: section.summary.no,
			unobserved: section.summary.unobserved
		}))
	];
}

function getLearningMeaning(areaId: string, indicators: string[], summary: string) {
	const meaningMap: Record<string, string> = {
		penglihatan:
			'Anak mungkin membutuhkan bahan belajar yang lebih jelas, kontras, dan mudah dijangkau. Posisi duduk serta pencahayaan perlu diamati agar akses belajar tetap nyaman.',
		pendengaran:
			'Anak mungkin membutuhkan dukungan visual, instruksi yang jelas, dan posisi duduk yang memudahkan akses terhadap suara serta wajah guru.',
		'berpikir-kognitif':
			'Anak mungkin lebih mudah mengikuti kegiatan jika tugas dipecah menjadi langkah kecil. Contoh konkret dapat menjadi area dukungan awal.',
		fisik:
			'Anak mungkin membutuhkan penyesuaian posisi duduk, alat belajar, atau cara mengikuti aktivitas agar tetap aman dan mandiri.',
		'sosial-komunikasi':
			'Interaksi dengan guru atau teman perlu diamati dalam beberapa situasi kelas. Anak dapat dibantu dengan isyarat visual, giliran yang jelas, dan respons yang konsisten.',
		'komunikasi-sosial-dan-perilaku-berulang':
			'Anak mungkin membutuhkan rutinitas yang lebih terstruktur, instruksi singkat, dan bantuan saat transisi kegiatan.',
		'motorik-fisik':
			'Tugas yang belum berhasil dapat menjadi target latihan bertahap. Tugas yang berhasil dapat menjadi kekuatan awal anak.',
		umum: 'Pola ini dapat menjadi area dukungan awal dalam kegiatan kelas. Respons anak perlu diamati lagi dengan instruksi singkat, contoh langsung, dan bantuan bertahap.'
	};
	const hasEvidence = indicators.length > 0 || summary.trim().length > 0;

	return hasEvidence ? meaningMap[areaId] || meaningMap.umum : meaningMap.umum;
}

function getNextObservations(areaId: string) {
	const observationMap: Record<string, string[]> = {
		penglihatan: [
			'Bandingkan respons anak saat bahan belajar diperbesar, didekatkan, atau diberi kontras.',
			'Amati keamanan anak saat berpindah tempat di kelas dan saat mengambil benda kecil.'
		],
		pendengaran: [
			'Amati respons anak saat instruksi diberikan verbal, visual, dan dengan contoh langsung.',
			'Catat apakah anak merespons ketika dipanggil dari jarak dekat dan saat tidak melihat guru.'
		],
		'berpikir-kognitif': [
			'Amati apakah anak merespons instruksi satu langkah tanpa bantuan tambahan.',
			'Catat bantuan yang paling membantu: contoh langsung, gambar, pengulangan, atau pendampingan.'
		],
		fisik: [
			'Amati postur, kelelahan, dan keamanan anak saat duduk, berjalan, atau memakai alat belajar.',
			'Catat aktivitas kelas yang paling membutuhkan penyesuaian posisi atau alat.'
		],
		'sosial-komunikasi': [
			'Amati respons anak saat diajak berinteraksi oleh teman dan guru.',
			'Catat apakah kontak perhatian muncul saat kegiatan individu, berpasangan, atau kelompok.'
		],
		'komunikasi-sosial-dan-perilaku-berulang': [
			'Catat situasi ketika perilaku muncul: saat transisi, tugas mandiri, atau interaksi kelompok.',
			'Amati respons anak saat rutinitas berubah atau pilihan kegiatan dibatasi.'
		],
		'motorik-fisik': [
			'Amati tugas motorik mana yang perlu latihan bertahap dengan contoh langsung.',
			'Catat apakah anak lebih terbantu dengan jeda, alat bantu, atau pengurangan langkah tugas.'
		]
	};

	return (
		observationMap[areaId] || [
			'Amati respons anak dalam instruksi satu langkah, tugas mandiri, dan interaksi kelompok.',
			'Catat situasi yang memudahkan atau menyulitkan anak mengikuti kegiatan kelas.'
		]
	).slice(0, 2);
}

function getSectionAreaIds(sectionId: string, type: 'observation' | 'motoric') {
	if (type === 'motoric') return ['motorik-fisik'];
	const areaMap: Record<string, string[]> = {
		penglihatan: ['penglihatan'],
		pendengaran: ['pendengaran'],
		berpikir: ['berpikir-kognitif'],
		fisik: ['fisik'],
		autisme: ['komunikasi-sosial-dan-perilaku-berulang', 'sosial-komunikasi']
	};

	return areaMap[sectionId] ?? [];
}

function toAreaOption(value: string) {
	const normalized = normalizeAreaId(value);
	if (!normalized) return null;
	return getAreaNameOption(normalized);
}

function getAreaNameOption(id: string) {
	const nameMap: Record<string, string> = {
		penglihatan: 'Penglihatan',
		pendengaran: 'Pendengaran',
		'berpikir-kognitif': 'Berpikir Kognitif',
		fisik: 'Fisik',
		'sosial-komunikasi': 'Sosial Komunikasi',
		'komunikasi-sosial-dan-perilaku-berulang': 'Komunikasi Sosial dan Perilaku Berulang',
		'motorik-fisik': 'Motorik Fisik'
	};

	return { id, name: nameMap[id] || toTitle(id) };
}

function normalizeAreaId(value: string) {
	const normalized = normalizeText(value)
		.replace(/\bhambatan\b/g, '')
		.replace(/\barea\b/g, '')
		.replace(/\s+/g, ' ')
		.trim();

	if (!normalized) return '';
	if (normalized.includes('penglihatan')) return 'penglihatan';
	if (normalized.includes('pendengaran')) return 'pendengaran';
	if (normalized.includes('berpikir') || normalized.includes('kognitif'))
		return 'berpikir-kognitif';
	if (normalized.includes('motorik')) return 'motorik-fisik';
	if (normalized.includes('sosial') && normalized.includes('perilaku')) {
		return 'komunikasi-sosial-dan-perilaku-berulang';
	}
	if (normalized.includes('autisme')) return 'komunikasi-sosial-dan-perilaku-berulang';
	if (normalized.includes('sosial') || normalized.includes('komunikasi'))
		return 'sosial-komunikasi';
	if (normalized.includes('fisik')) return 'fisik';

	return normalized.replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function getItemsByResponse(
	section: SerializedScreeningSection,
	response: SerializedScreeningItem['response']
) {
	return section.items.filter((item) => item.response === response);
}

function getSafeSectionTitle(section: Pick<SerializedScreeningSection, 'id' | 'title'>) {
	return section.id === 'autisme' ? 'Komunikasi sosial' : section.title.replace('Hambatan ', '');
}

function getSafeStudentLabel(value: string | null, shortId: string) {
	const cleanValue = cleanText(value, '');
	if (!cleanValue || isAuditValue(cleanValue)) return `Siswa #${shortId}`;

	const initials = cleanValue
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((part) => `${part[0]?.toUpperCase()}.`)
		.join(' ');

	return initials ? `Siswa ${initials}` : `Siswa #${shortId}`;
}

function cleanText(value: unknown, fallback = '-') {
	if (value === null || value === undefined) return fallback;
	const text = String(value).trim().replace(/\s+/g, ' ');
	if (!text || text === 'undefined' || text === 'null' || isAuditValue(text)) return fallback;

	return sanitizeDisplayText(text);
}

function sanitizeDisplayText(value: string) {
	return value
		.replace(/\bmengalami kesulitan\b/gi, 'Kesulitan terlihat saat')
		.replace(/\bkata-kata yang aneh\b/gi, 'kata-kata yang belum biasa')
		.replace(/\bsuka merusak\b/gi, 'Perilaku merusak muncul pada observasi')
		.replace(/\banak autis\b/gi, 'anak dengan kebutuhan dukungan komunikasi sosial')
		.replace(/\bautisme\b/gi, 'komunikasi sosial dan perilaku berulang');
}

function isAuditValue(value: string) {
	return /AUDIT|RAHASIA|SECRET|TOKEN|API_KEY/i.test(value);
}

function trimSentence(value: string) {
	const cleanValue = cleanText(value, '');
	if (!cleanValue) return '';
	return cleanValue.replace(/[.。]+$/g, '') + '.';
}

function dedupeText(values: string[]) {
	const seen: string[] = [];
	return values
		.map((item) => cleanText(item, ''))
		.filter((item) => {
			const key = normalizeText(item);
			if (!key || seen.includes(key)) return false;
			seen.push(key);
			return true;
		});
}

function dedupeById<T extends { id: string }>(values: T[]) {
	const seen: string[] = [];
	return values.filter((item) => {
		if (seen.includes(item.id)) return false;
		seen.push(item.id);
		return true;
	});
}

function normalizeText(value: string) {
	return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

function toTitle(value: string) {
	return value
		.split('-')
		.filter(Boolean)
		.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
		.join(' ');
}

function isSafeClassroomStep(value: string) {
	const normalized = normalizeText(value);
	return !['diagnosis', 'diagnosa', 'obat', 'medis'].some((term) => normalized.includes(term));
}

function formatInputDate(value: string | null) {
	if (!value) return '';
	const date = new Date(`${value}T00:00:00`);
	if (Number.isNaN(date.getTime())) return cleanText(value, '');
	return formatDate(date);
}

function formatDate(value: Date) {
	return new Intl.DateTimeFormat('id-ID', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		timeZone: 'Asia/Jayapura'
	}).format(value);
}

function formatDateTime(value: Date) {
	return new Intl.DateTimeFormat('id-ID', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
		timeZone: 'Asia/Jayapura'
	}).format(value);
}
