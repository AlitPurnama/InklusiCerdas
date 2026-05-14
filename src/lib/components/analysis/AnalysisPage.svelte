<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { env } from '$env/dynamic/public';
	import AppShell from '$lib/components/app-shell/AppShell.svelte';
	import { untrack } from 'svelte';
	import {
		Brain,
		ClipboardCheck,
		Download,
		FileText,
		HeartHandshake,
		UsersRound
	} from 'lucide-svelte';
	import type {
		ScreeningAnalysisResult,
		ScreeningDbStatus,
		ScreeningDraftPayload,
		ScreeningListItem,
		ScreeningParentSummary,
		SerializedScreeningItem,
		SerializedScreeningSection
	} from '$lib/screening/types';

	type SelectedScreening = {
		id: string;
		status: ScreeningDbStatus;
		name?: string | null;
		rawPayload?: ScreeningDraftPayload | null;
		analysisResult?: ScreeningAnalysisResult | null;
		parentSummary?: ScreeningParentSummary | null;
	};

	type AreaDetail = {
		id: string;
		name: string;
		focus: string;
		indicators: string[];
		learningMeaning: string;
		nextObservations: string[];
	};

	type ChecklistSummaryRow = {
		id: string;
		title: string;
		type: 'observation' | 'motoric';
		yes: number;
		no: number;
		unobserved: number;
	};

	type AreaOption = {
		id: string;
		name: string;
	};

	let { data } = $props<{
		data: {
			screenings: ScreeningListItem[];
			selected: SelectedScreening | null;
			aiAnalysisEnabled: boolean;
			loadError: string;
		};
	}>();

	const enableScreeningExport = env.PUBLIC_ENABLE_SCREENING_EXPORT === 'true';

	let screenings = $state<ScreeningListItem[]>(untrack(() => data.screenings));
	let selected = $state<SelectedScreening | null>(untrack(() => data.selected));
	let analyzingId = $state('');
	let deletingDraftId = $state('');
	let downloadingReportId = $state('');
	let actionError = $state('');

	$effect(() => {
		screenings = data.screenings;
		selected = data.selected;
		actionError = '';
		analyzingId = '';
		deletingDraftId = '';
		downloadingReportId = '';
	});

	const analysis = $derived(selected?.analysisResult);
	const parentSummary = $derived(selected?.parentSummary);
	const screeningPayload = $derived(selected?.rawPayload ?? null);
	const selectedDisplayName = $derived(selected ? getSafeStudentLabel(selected) : '');
	const selectedScreeningLabel = $derived(selected ? getSafeScreeningLabel(selected) : '');
	const tendencyHeadline = $derived(analysis ? getTendencyHeadline(analysis) : '');
	const areaOptions = $derived(analysis ? getAreaOptions(analysis, screeningPayload) : []);
	const areaDetails = $derived(analysis ? buildAreaDetails(analysis, screeningPayload) : []);
	const otherAreaOptions = $derived(areaOptions.slice(3));
	const notableIndicators = $derived(
		analysis ? getNotableIndicators(analysis, screeningPayload) : []
	);
	const confidenceReason = $derived(
		analysis ? getConfidenceReason(analysis, screeningPayload) : ''
	);
	const prioritySteps = $derived(analysis ? getPrioritySteps(analysis) : []);
	const checklistSummaryRows = $derived(
		screeningPayload ? getChecklistSummaryRows(screeningPayload) : []
	);
	const selectedStatusLabel = $derived(selected ? getStatusLabel(selected.status) : '');
	const readyWithoutAnalysis = $derived(
		Boolean(selected && selected.status === 'READY' && !analysis && !parentSummary)
	);
	const canAnalyzeSelected = $derived(data.aiAnalysisEnabled && readyWithoutAnalysis);
	const canEditSelected = $derived(selected?.status === 'DRAFT');
	const isAnalyzingSelected = $derived(Boolean(selected && analyzingId === selected.id));
	const isDeletingSelectedDraft = $derived(Boolean(selected && deletingDraftId === selected.id));
	const isDownloadingSelectedReport = $derived(
		Boolean(selected && downloadingReportId === selected.id)
	);

	function isAuditValue(value: unknown) {
		return typeof value === 'string' && /AUDIT|RAHASIA/i.test(value);
	}

	function getSafeStudentLabel(screening: { id: string; name?: string | null }) {
		if (!screening.name || isAuditValue(screening.name))
			return `Siswa #${screening.id.slice(0, 4).toUpperCase()}`;
		return screening.name;
	}

	function getSafeScreeningLabel(screening: { id: string }) {
		return `Screening #${screening.id.slice(0, 8).toUpperCase()}`;
	}

	function getStatusLabel(status: ScreeningDbStatus | ScreeningListItem['status']) {
		if (status === 'DRAFT' || status === 'draft') return 'Draft';
		if (status === 'READY' || status === 'ready') return 'Siap Dianalisis';
		return 'Sudah Dianalisis';
	}

	function getTendencyHeadline(value: { kategoriPerhatian?: string[]; levelKeyakinan?: string }) {
		const firstCategory = value.kategoriPerhatian?.find(Boolean);
		if (!firstCategory) return 'Perlu Observasi Lanjutan';
		return firstCategory.length > 48 ? 'Area Perhatian Awal' : firstCategory;
	}

	function getAreaOptions(
		value: Pick<ScreeningAnalysisResult, 'areaPerhatian' | 'kategoriPerhatian'>,
		payload: ScreeningDraftPayload | null
	) {
		const fromAnalysis = [...value.areaPerhatian, ...value.kategoriPerhatian]
			.map(toAreaOption)
			.filter(Boolean) as AreaOption[];
		const fromPayload = payload ? getAreaOptionsFromPayload(payload) : [];

		return dedupeAreaOptions([...fromAnalysis, ...fromPayload]);
	}

	function buildAreaDetails(
		value: ScreeningAnalysisResult,
		payload: ScreeningDraftPayload | null
	): AreaDetail[] {
		return getAreaOptions(value, payload)
			.slice(0, 3)
			.map((area) => {
				const indicators = getAreaIndicators(area.id, value, payload);

				return {
					...area,
					focus: getAreaFocus(area.id),
					indicators,
					learningMeaning: getLearningMeaning(area.id, indicators, value.kecenderunganAwal),
					nextObservations: getNextObservations(area.id)
				};
			});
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

		return dedupeAreaOptions([...observationAreas, ...motoricAreas]);
	}

	function getAreaIndicators(
		areaId: string,
		value: ScreeningAnalysisResult,
		payload: ScreeningDraftPayload | null
	) {
		const indicators = payload ? getChecklistIndicatorsForArea(areaId, payload) : [];
		const fallback = sanitizeAnalysisIndicators(value.indikatorMenonjol, payload);

		return dedupeText([...indicators, ...fallback]).slice(0, 3);
	}

	function getChecklistIndicatorsForArea(areaId: string, payload: ScreeningDraftPayload) {
		const acceptedAreaIds = areaId === 'fisik' ? ['fisik', 'motorik-fisik'] : [areaId];
		const observationIndicators = payload.sections.observation.flatMap((section) => {
			if (
				!getSectionAreaIds(section.id, 'observation').some((id) => acceptedAreaIds.includes(id))
			) {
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

	function getNotableIndicators(
		value: ScreeningAnalysisResult,
		payload: ScreeningDraftPayload | null
	) {
		const fromAnalysis = sanitizeAnalysisIndicators(value.indikatorMenonjol, payload);
		if (fromAnalysis.length) return fromAnalysis.slice(0, 5);
		if (!payload) return [];

		const observationIndicators = payload.sections.observation
			.filter((section) => section.summary.yes > 0)
			.sort((a, b) => b.summary.yes - a.summary.yes)
			.flatMap((section) =>
				getItemsByResponse(section, 'yes').map(
					(item) => `${getSafeSectionTitle(section)}: ${trimSentence(item.text)}`
				)
			);
		const motoricPracticeAreas = payload.sections.motoric
			.filter((section) => section.summary.no > 0)
			.sort((a, b) => b.summary.no - a.summary.no)
			.flatMap((section) =>
				getItemsByResponse(section, 'no').map(
					(item) => `${getSafeSectionTitle(section)} perlu latihan: ${trimSentence(item.text)}`
				)
			);

		return dedupeText([...observationIndicators, ...motoricPracticeAreas]).slice(0, 5);
	}

	function sanitizeAnalysisIndicators(indicators: string[], payload: ScreeningDraftPayload | null) {
		const successfulMotoricTasks = payload
			? payload.sections.motoric.flatMap((section) =>
					getItemsByResponse(section, 'yes').map((item) => normalizeText(item.text))
				)
			: [];

		return dedupeText(indicators)
			.filter((item) => !successfulMotoricTasks.some((task) => normalizeText(item).includes(task)))
			.map((item) => truncateText(trimSentence(item), 120));
	}

	function getConfidenceReason(
		value: ScreeningAnalysisResult,
		payload: ScreeningDraftPayload | null
	) {
		if (!payload) {
			return 'Level ini mempertimbangkan jumlah indikator yang teramati, item yang belum diobservasi, dan konsistensi pola checklist.';
		}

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
			return `${value.levelKeyakinan}, karena beberapa indikator tampak pada area utama dan data checklist cukup untuk dukungan awal.`;
		}
		return 'Level ini mempertimbangkan jumlah indikator yang teramati, item yang belum diobservasi, dan konsistensi pola checklist.';
	}

	function getPrioritySteps(value: ScreeningAnalysisResult) {
		const recommendations = value.rekomendasiPembelajaran;
		const candidates = [
			...recommendations.pendekatanKomunikasi,
			...recommendations.metodeBelajar,
			...recommendations.strukturPembelajaran,
			...recommendations.lingkunganBelajar,
			...recommendations.contohAktivitas,
			...value.rekomendasiAsesmenLanjutan
		]
			.map((item) => truncateText(trimSentence(item), 110))
			.filter(isSafeClassroomStep);

		return dedupeText(candidates).slice(0, 3);
	}

	function getChecklistSummaryRows(payload: ScreeningDraftPayload): ChecklistSummaryRow[] {
		return [
			...payload.sections.observation.map((section) => ({
				id: section.id,
				title: getSafeSectionTitle(section),
				type: 'observation' as const,
				...section.summary
			})),
			...payload.sections.motoric.map((section) => ({
				id: section.id,
				title: getSafeSectionTitle(section),
				type: 'motoric' as const,
				...section.summary
			}))
		];
	}

	function getAreaFocus(areaId: string) {
		const focusMap: Record<string, string> = {
			penglihatan: 'Respons terhadap objek, tulisan, arah ruang, cahaya, dan orientasi.',
			pendengaran: 'Respons terhadap suara, instruksi verbal, kontak perhatian, dan komunikasi.',
			'berpikir-kognitif':
				'Pemahaman instruksi, penyelesaian tugas, kemandirian, dan kebutuhan contoh konkret.',
			fisik: 'Postur, akses alat belajar, koordinasi gerak, keamanan, dan kelelahan.',
			'sosial-komunikasi':
				'Respons sosial, kontak mata, komunikasi timbal balik, dan interaksi dengan teman/guru.',
			'komunikasi-sosial-dan-perilaku-berulang':
				'Transisi kegiatan, fleksibilitas rutinitas, minat khusus, dan perilaku berulang.',
			'motorik-fisik':
				'Tugas motorik yang berhasil, tugas yang perlu latihan, koordinasi kasar/halus.'
		};

		return (
			focusMap[areaId] || 'Respons belajar, interaksi, kemandirian, dan kebutuhan dukungan awal.'
		);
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

	function getAreaNameOption(id: string): AreaOption {
		const nameMap: Record<string, string> = {
			penglihatan: 'Penglihatan',
			pendengaran: 'Pendengaran',
			'berpikir-kognitif': 'Berpikir Kognitif',
			fisik: 'Fisik',
			'sosial-komunikasi': 'Sosial Komunikasi',
			'komunikasi-sosial-dan-perilaku-berulang': 'Komunikasi Sosial dan Perilaku Berulang',
			'motorik-fisik': 'Motorik Fisik'
		};

		return { id, name: nameMap[id] || valueToTitle(id) };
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

	function dedupeAreaOptions(values: AreaOption[]) {
		const seen: string[] = [];
		return values.filter((item) => {
			if (seen.includes(item.id)) return false;
			seen.push(item.id);
			return true;
		});
	}

	function dedupeText(values: string[]) {
		const seen: string[] = [];
		return values
			.map((item) => item.trim())
			.filter((item) => {
				const key = normalizeText(item);
				if (!key || seen.includes(key)) return false;
				seen.push(key);
				return true;
			});
	}

	function normalizeText(value: string) {
		return value.toLowerCase().replace(/\s+/g, ' ').trim();
	}

	function trimSentence(value: string) {
		return (
			sanitizeDisplayText(value)
				.trim()
				.replace(/\s+/g, ' ')
				.replace(/[.。]+$/g, '') + '.'
		);
	}

	function sanitizeDisplayText(value: string) {
		return value
			.replace(/\bmengalami kesulitan\b/gi, 'Kesulitan terlihat saat')
			.replace(/\bkata-kata yang aneh\b/gi, 'kata-kata yang belum biasa')
			.replace(/\bsuka merusak\b/gi, 'Perilaku merusak muncul pada observasi')
			.replace(/\banak autis\b/gi, 'area komunikasi sosial dan perilaku berulang')
			.replace(/\bautisme\b/gi, 'komunikasi sosial dan perilaku berulang');
	}

	function truncateText(value: string, maxLength: number) {
		if (value.length <= maxLength) return value;
		return `${value.slice(0, maxLength - 3).trim()}...`;
	}

	function valueToTitle(value: string) {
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

	async function analyzeSelected() {
		if (!selected || !canAnalyzeSelected || analyzingId) return;

		analyzingId = selected.id;
		actionError = '';

		try {
			const response = await fetch(`/api/screenings/${selected.id}/analyze`, { method: 'POST' });
			const result = (await response.json().catch(() => null)) as {
				success?: boolean;
				message?: string;
				data?: {
					screening?: SelectedScreening;
					analysis?: ScreeningAnalysisResult;
					parentSummary?: ScreeningParentSummary;
					cached?: boolean;
				};
			} | null;

			if (
				!response.ok ||
				!result?.success ||
				!result.data?.analysis ||
				!result.data.parentSummary
			) {
				throw new Error(mapAnalyzeError(response.status, result?.message));
			}

			selected = {
				...(result.data.screening ?? selected),
				status: 'ANALYZED',
				analysisResult: result.data.analysis,
				parentSummary: result.data.parentSummary
			};
			screenings = screenings.map((item: ScreeningListItem) =>
				item.id === selected?.id
					? {
							...item,
							status: 'selesai',
							dbStatus: 'ANALYZED',
							actionLabel: 'Lihat Hasil'
						}
					: item
			);
		} catch (error) {
			actionError = error instanceof Error ? error.message : 'Analisis gagal diproses. Coba lagi.';
		} finally {
			analyzingId = '';
		}
	}

	async function downloadSelectedReport() {
		if (!selected || downloadingReportId) return;

		downloadingReportId = selected.id;
		actionError = '';

		try {
			const response = await fetch(`/api/screenings/${selected.id}/report.pdf`);

			if (!response.ok) {
				const result = (await response.json().catch(() => null)) as {
					message?: string;
				} | null;
				throw new Error(result?.message || mapReportError(response.status));
			}

			const blob = await response.blob();
			const url = URL.createObjectURL(blob);
			const anchor = document.createElement('a');
			anchor.href = url;
			anchor.download = getReportFilename(response, selected.id);
			document.body.append(anchor);
			anchor.click();
			anchor.remove();
			URL.revokeObjectURL(url);
		} catch (error) {
			actionError =
				error instanceof Error
					? error.message
					: 'Gagal mengunduh laporan PDF. Coba ulangi beberapa saat lagi.';
		} finally {
			downloadingReportId = '';
		}
	}

	async function deleteSelectedDraft() {
		if (!selected || selected.status !== 'DRAFT' || deletingDraftId) return;
		if (!confirm('Hapus draft screening ini?')) return;

		deletingDraftId = selected.id;
		actionError = '';

		try {
			const response = await fetch(`/api/screenings/${selected.id}`, { method: 'DELETE' });
			const result = (await response.json().catch(() => null)) as {
				success?: boolean;
				message?: string;
			} | null;

			if (!response.ok || !result?.success) {
				throw new Error(result?.message || 'Gagal menghapus draft.');
			}

			screenings = screenings.filter((item: ScreeningListItem) => item.id !== selected?.id);
			selected = null;
			await goto(resolve('/hasil-analisis'));
		} catch (error) {
			actionError = error instanceof Error ? error.message : 'Gagal menghapus draft.';
		} finally {
			deletingDraftId = '';
		}
	}

	function mapAnalyzeError(status: number, message = '') {
		if (message.includes('dinonaktifkan')) {
			return 'Analisis AI sedang dinonaktifkan.';
		}
		if (status === 429 || message.includes('membatasi request') || message.includes('kuota')) {
			return 'Layanan AI sedang membatasi request atau kuota sedang habis. Coba lagi beberapa saat lagi.';
		}
		if (status === 503 || message.includes('API_KEY') || message.includes('dikonfigurasi')) {
			return 'Konfigurasi layanan AI belum tersedia.';
		}
		if (message.includes('format yang belum valid') || message.includes('Output AI')) {
			return 'Analisis belum dapat diproses. Coba ulangi beberapa saat lagi.';
		}
		return 'Analisis gagal diproses. Coba lagi.';
	}

	function mapReportError(status: number) {
		if (status === 401) return 'Login diperlukan untuk mengunduh laporan.';
		if (status === 404) return 'Screening tidak ditemukan.';
		if (status === 409)
			return 'Laporan PDF belum tersedia karena screening belum selesai dianalisis.';
		return 'Gagal mengunduh laporan PDF. Coba ulangi beberapa saat lagi.';
	}

	function getReportFilename(response: Response, id: string) {
		const disposition = response.headers.get('content-disposition') ?? '';
		const match = /filename="?([^"]+)"?/i.exec(disposition);
		return match?.[1] ?? `laporan-screening-${id.slice(0, 8).toUpperCase()}.pdf`;
	}

	function exportSelectedJson() {
		if (!selected?.rawPayload) return;

		const blob = new Blob([JSON.stringify(selected.rawPayload, null, 2)], {
			type: 'application/json;charset=utf-8'
		});
		const url = URL.createObjectURL(blob);
		const anchor = document.createElement('a');
		const exportDate =
			selected.rawPayload.student.screeningDate || new Date().toISOString().slice(0, 10);

		anchor.href = url;
		anchor.download = `screening-${exportDate}-${selected.id.slice(0, 8).toUpperCase()}.json`;
		document.body.append(anchor);
		anchor.click();
		anchor.remove();
		URL.revokeObjectURL(url);
	}
</script>

<AppShell active="Hasil Analisis">
	<section class="analysis-page" aria-labelledby="analysis-title">
		<header class="page-header">
			<div>
				<p>Hasil Analisis</p>
				<h1 id="analysis-title">Rekomendasi Screening Awal</h1>
			</div>
			<a class="new-link" href={resolve('/screening/baru')}>Mulai Screening Baru</a>
		</header>

		{#if data.loadError}
			<div class="notice notice--error">{data.loadError}</div>
		{/if}

		<div class="analysis-layout">
			<aside class="result-list" aria-label="Daftar hasil analisis">
				<h2>Screening Tersimpan</h2>
				{#each screenings as screening (screening.id)}
					<a
						class:active={selected?.id === screening.id}
						class="result-link"
						href={resolve((screening.actionHref ?? `/hasil-analisis?id=${screening.id}`) as '/')}
					>
						<strong>{getSafeStudentLabel(screening)}</strong>
						<span>{getSafeScreeningLabel(screening)}</span>
						<small>{getStatusLabel(screening.dbStatus)}</small>
					</a>
				{:else}
					<p class="empty-copy">Belum ada screening tersimpan.</p>
				{/each}
			</aside>

			{#if selected && analysis && parentSummary}
				<div class="analysis-content">
					<section class="summary-card">
						<div class="card-title">
							<span><Brain size={24} strokeWidth={1.9} /></span>
							<div>
								<h2>{selectedDisplayName}</h2>
								<p>{selectedScreeningLabel}</p>
							</div>
						</div>

						<div class="summary-actions">
							{#if enableScreeningExport && selected.rawPayload}
								<div class="export-action-block">
									<p>
										File JSON dapat berisi data identitas dan hasil screening. Gunakan hanya untuk
										kebutuhan internal dan jangan dibagikan sembarangan.
									</p>
									<button class="print-action" type="button" onclick={exportSelectedJson}>
										<Download size={18} strokeWidth={1.9} />
										<span>Unduh JSON Screening</span>
									</button>
								</div>
							{/if}
							<button
								class="print-action"
								type="button"
								disabled={isDownloadingSelectedReport}
								onclick={downloadSelectedReport}
							>
								<Download size={18} strokeWidth={1.9} />
								<span>{isDownloadingSelectedReport ? 'Menyiapkan PDF...' : 'Simpan ke PDF'}</span>
							</button>
						</div>

						{#if actionError}
							<div class="notice notice--error action-error">{actionError}</div>
						{/if}

						<div class="metric-grid">
							<div>
								<span>Kecenderungan Awal</span>
								<strong>{tendencyHeadline}</strong>
								<p>{analysis.kecenderunganAwal}</p>
							</div>
							<div>
								<span>Level Keyakinan</span>
								<strong>{analysis.levelKeyakinan}</strong>
								<p>{confidenceReason}</p>
							</div>
						</div>

						<p class="disclaimer-copy">{analysis.disclaimer}</p>
					</section>

					<section class="summary-card">
						<div class="card-title">
							<span><ClipboardCheck size={24} strokeWidth={1.9} /></span>
							<div>
								<h2>Area Perhatian</h2>
								<p>Area utama, indikator checklist, dan hal yang perlu diamati guru.</p>
							</div>
						</div>
						<p class="area-safety-copy">
							Bagian ini bukan diagnosis. Ini menjelaskan area dukungan awal berdasarkan indikator
							checklist.
						</p>
						<div class="chip-list">
							{#each areaOptions.slice(0, 3) as item (item.id)}
								<span>{item.name}</span>
							{:else}
								<span>Belum ada area perhatian spesifik.</span>
							{/each}
							{#if otherAreaOptions.length}
								<span>Area lain: {otherAreaOptions.map((item) => item.name).join(', ')}</span>
							{/if}
						</div>

						<div class="area-detail-list">
							{#each areaDetails as area (area.id)}
								<article class="area-detail-card">
									<h3>{area.name}</h3>
									<div class="area-detail-block">
										<strong>Fokus pengamatan</strong>
										<p>{area.focus}</p>
									</div>
									<div class="area-detail-block">
										<strong>Indikator dari screening</strong>
										<ul>
											{#each area.indicators as item (item)}
												<li>{item}</li>
											{:else}
												<li>Belum ada indikator spesifik yang cukup kuat pada area ini.</li>
											{/each}
										</ul>
									</div>
									<div class="area-detail-block">
										<strong>Makna untuk pembelajaran</strong>
										<p>{area.learningMeaning}</p>
									</div>
									<div class="area-detail-block">
										<strong>Yang bisa diamati berikutnya</strong>
										<ul>
											{#each area.nextObservations as item (item)}
												<li>{item}</li>
											{/each}
										</ul>
									</div>
								</article>
							{/each}
						</div>
					</section>

					<section class="summary-card evidence-card">
						<div class="card-title">
							<span><FileText size={24} strokeWidth={1.9} /></span>
							<div>
								<h2>Indikator Menonjol</h2>
								<p>Dasar utama dari checklist yang sudah disaring.</p>
							</div>
						</div>

						<ul class="evidence-list">
							{#each notableIndicators as item (item)}
								<li>{item}</li>
							{:else}
								<li>Belum ada indikator menonjol yang cukup spesifik.</li>
							{/each}
						</ul>
					</section>

					{#if checklistSummaryRows.length}
						<section class="summary-card checklist-card">
							<div class="card-title">
								<span><ClipboardCheck size={24} strokeWidth={1.9} /></span>
								<div>
									<h2>Ringkasan Checklist</h2>
									<p>Jumlah respons per area tanpa menampilkan item mentah.</p>
								</div>
							</div>

							<div class="checklist-summary-list">
								{#each checklistSummaryRows as row (row.id)}
									<div class="checklist-summary-row">
										<strong>{row.title}</strong>
										<p>
											{#if row.type === 'observation'}
												{row.yes} indikator tampak, {row.no} tidak tampak, {row.unobserved}
												belum diobservasi.
											{:else}
												{row.yes} berhasil, {row.no} perlu latihan, {row.unobserved} belum diobservasi.
											{/if}
										</p>
									</div>
								{/each}
							</div>
						</section>
					{/if}

					<section class="summary-card">
						<div class="card-title">
							<span><FileText size={24} strokeWidth={1.9} /></span>
							<div>
								<h2>Rekomendasi Guru</h2>
								<p>Langkah praktis untuk pembelajaran awal.</p>
							</div>
						</div>

						<div class="recommendation-grid">
							<div>
								<h3>Pendekatan Komunikasi</h3>
								<ul>
									{#each analysis.rekomendasiPembelajaran.pendekatanKomunikasi as item (item)}
										<li>{item}</li>
									{/each}
								</ul>
							</div>
							<div>
								<h3>Metode Belajar</h3>
								<ul>
									{#each analysis.rekomendasiPembelajaran.metodeBelajar as item (item)}
										<li>{item}</li>
									{/each}
								</ul>
							</div>
							<div>
								<h3>Lingkungan Belajar</h3>
								<ul>
									{#each analysis.rekomendasiPembelajaran.lingkunganBelajar as item (item)}
										<li>{item}</li>
									{/each}
								</ul>
							</div>
							<div>
								<h3>Aktivitas</h3>
								<ul>
									{#each analysis.rekomendasiPembelajaran.contohAktivitas as item (item)}
										<li>{item}</li>
									{/each}
								</ul>
							</div>
						</div>
					</section>

					<section class="summary-card priority-card">
						<div class="card-title">
							<span><ClipboardCheck size={24} strokeWidth={1.9} /></span>
							<div>
								<h2>Prioritas 3 Langkah Awal</h2>
								<p>Langkah praktis yang paling aman untuk dicoba guru lebih dulu.</p>
							</div>
						</div>

						<ol class="priority-list">
							{#each prioritySteps as item (item)}
								<li>{item}</li>
							{:else}
								<li>Gunakan instruksi satu langkah dengan contoh langsung.</li>
								<li>Catat respons anak saat transisi kegiatan selama satu minggu.</li>
								<li>Latih satu keterampilan secara bertahap dan pantau bantuan yang efektif.</li>
							{/each}
						</ol>
					</section>

					<section class="summary-card">
						<div class="card-title">
							<span><UsersRound size={24} strokeWidth={1.9} /></span>
							<div>
								<h2>Ringkasan Orang Tua</h2>
								<p>{parentSummary.kesimpulanSederhana}</p>
							</div>
						</div>
						<h3 class="list-label">Saran di rumah</h3>
						<ul class="parent-list">
							{#each parentSummary.saranDiRumah as item (item)}
								<li>{item}</li>
							{/each}
						</ul>
						<p class="support-copy">
							<HeartHandshake size={19} strokeWidth={1.9} />
							<span>{parentSummary.kalimatDukungan}</span>
						</p>
					</section>

					{#if analysis.rekomendasiAsesmenLanjutan.length || analysis.saranPenempatanAwal}
						<section class="summary-card follow-up-card">
							<div class="card-title">
								<span><ClipboardCheck size={24} strokeWidth={1.9} /></span>
								<div>
									<h2>Saran Tindak Lanjut</h2>
									<p>Gunakan sebagai bahan diskusi awal, bukan keputusan final.</p>
								</div>
							</div>

							{#if analysis.rekomendasiAsesmenLanjutan.length}
								<ul class="follow-up-list">
									{#each analysis.rekomendasiAsesmenLanjutan as item (item)}
										<li>{item}</li>
									{/each}
								</ul>
							{/if}

							{#if analysis.saranPenempatanAwal}
								<p class="placement-copy">{analysis.saranPenempatanAwal}</p>
							{/if}
						</section>
					{/if}
				</div>
			{:else if selected}
				<div class="analysis-content">
					<section class="summary-card action-state-card">
						<div class="card-title">
							<span><ClipboardCheck size={24} strokeWidth={1.9} /></span>
							<div>
								<p class="status-label">{selectedStatusLabel}</p>
								{#if selected.status === 'DRAFT'}
									<h2>Screening masih draft</h2>
									<p>Lanjutkan pengisian sebelum dianalisis.</p>
								{:else if readyWithoutAnalysis && data.aiAnalysisEnabled}
									<h2>Screening Siap Dianalisis</h2>
									<p>
										Data screening sudah tersimpan dan siap diproses oleh AI sebagai dukungan
										screening awal.
									</p>
								{:else if readyWithoutAnalysis}
									<h2>Screening Siap Ditinjau</h2>
									<p>
										Analisis AI sedang dinonaktifkan. Gunakan Export JSON untuk mengirim data
										screening ke tim.
									</p>
								{:else}
									<h2>Status screening belum bisa dianalisis</h2>
									<p>Periksa kembali status screening sebelum memproses hasil AI.</p>
								{/if}
							</div>
						</div>

						{#if actionError}
							<div class="notice notice--error action-error">{actionError}</div>
						{/if}

						<div class="state-actions">
							{#if canEditSelected}
								<a class="primary-action" href={resolve(`/screening/${selected.id}/edit` as '/')}>
									Lanjutkan Screening
								</a>
								<button
									class="secondary-action"
									type="button"
									disabled={isDeletingSelectedDraft}
									onclick={deleteSelectedDraft}
								>
									{isDeletingSelectedDraft ? 'Menghapus...' : 'Hapus Draft'}
								</button>
							{:else if canAnalyzeSelected}
								<button
									class="primary-action"
									type="button"
									disabled={isAnalyzingSelected}
									onclick={analyzeSelected}
								>
									{isAnalyzingSelected ? 'Menganalisis...' : 'Analisis AI'}
								</button>
							{/if}

							{#if enableScreeningExport && selected.rawPayload && selected.status !== 'DRAFT'}
								<div class="export-action-block">
									<p>
										File JSON dapat berisi data identitas dan hasil screening. Gunakan hanya untuk
										kebutuhan internal dan jangan dibagikan sembarangan.
									</p>
									<button class="secondary-action export-action" type="button" onclick={exportSelectedJson}>
										<Download size={18} strokeWidth={1.9} />
										<span>Unduh JSON Screening</span>
									</button>
								</div>
							{/if}
						</div>
					</section>
				</div>
			{:else}
				<div class="notice">Pilih screening dari daftar untuk melihat hasil analisis.</div>
			{/if}
		</div>
	</section>
</AppShell>

<style lang="postcss">
	@reference "tailwindcss";

	.analysis-page {
		@apply flex flex-col gap-8;
	}

	.page-header {
		@apply flex items-start justify-between gap-6;
	}

	.page-header p {
		@apply m-0 text-base leading-[1.2] font-semibold text-[var(--color-secondary)];
	}

	h1 {
		@apply mt-2 mb-0 text-[38px] leading-[1.2] font-bold text-[var(--color-primary)];
	}

	.new-link {
		@apply inline-flex min-h-12 items-center rounded-lg bg-[var(--color-primary)] px-6 text-base font-bold text-[var(--color-on-primary)];
	}

	.analysis-layout {
		@apply grid items-start gap-7;
		grid-template-columns: 340px minmax(0, 1fr);
	}

	.result-list,
	.summary-card,
	.notice {
		@apply rounded-xl border bg-[var(--color-surface-container-lowest)] p-6 shadow-[var(--shadow-card)];
		border-color: var(--color-outline-variant);
	}

	.result-list {
		@apply sticky top-[79px] flex flex-col gap-3;
	}

	.result-list h2,
	.summary-card h2 {
		@apply m-0 text-[22px] leading-[1.25] font-bold text-[var(--color-primary)];
	}

	.result-link {
		@apply flex flex-col gap-1 rounded-lg border px-4 py-3;
		border-color: var(--color-outline-variant);
	}

	.result-link.active {
		@apply bg-[var(--color-secondary-fixed)] text-[var(--color-on-secondary-fixed)];
	}

	.result-link strong {
		@apply text-base leading-[1.3] text-[var(--color-primary)];
	}

	.result-link span,
	.result-link small,
	.empty-copy,
	.notice,
	.summary-card p,
	.summary-card li {
		@apply text-base leading-[1.5] text-[var(--color-on-surface-variant)];
	}

	.notice--error {
		@apply bg-[var(--color-error-container)] text-[var(--color-on-error-container)];
	}

	.action-error {
		@apply mt-6 shadow-none;
	}

	.analysis-content {
		@apply flex min-w-0 flex-col gap-6;
	}

	.card-title {
		@apply flex items-start gap-4;
	}

	.card-title span:first-child {
		@apply grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[var(--color-secondary-fixed)] text-[var(--color-secondary)];
	}

	.card-title p {
		@apply mt-2 mb-0;
	}

	.metric-grid,
	.recommendation-grid {
		@apply mt-6 grid grid-cols-2 gap-4;
	}

	.metric-grid div,
	.recommendation-grid div {
		@apply rounded-lg bg-[var(--color-surface-container-low)] p-4;
	}

	.metric-grid span {
		@apply block text-sm font-semibold text-[var(--color-on-surface-variant)];
	}

	.metric-grid strong {
		@apply mt-2 block text-[24px] leading-[1.2] font-bold text-[var(--color-primary)];
	}

	.metric-grid p,
	.disclaimer-copy,
	.placement-copy {
		@apply mt-3 mb-0 text-sm leading-[1.55] text-[var(--color-on-surface-variant)];
	}

	.summary-actions {
		@apply mt-5 flex flex-wrap gap-3;
	}

	.export-action-block {
		@apply flex max-w-[460px] flex-col items-start gap-2 rounded-lg border bg-[var(--color-tertiary-fixed)] p-3;
		border-color: color-mix(in srgb, var(--color-tertiary) 28%, transparent);
	}

	.export-action-block p {
		@apply m-0 text-sm leading-[1.45] font-semibold text-[var(--color-tertiary)];
	}

	.print-action {
		@apply inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-bold text-[var(--color-primary)];
		border-color: var(--color-outline-variant);
	}

	.print-action:hover {
		@apply bg-[var(--color-surface-container-low)];
	}

	.print-action:disabled {
		@apply cursor-not-allowed opacity-65;
	}

	.chip-list {
		@apply mt-6 flex flex-wrap gap-3;
	}

	.area-safety-copy {
		@apply mt-4 mb-0 rounded-lg bg-[var(--color-surface-container-low)] px-4 py-3 text-[15px] leading-[1.5];
	}

	.chip-list span {
		@apply rounded-full bg-[var(--color-secondary-fixed)] px-4 py-2 text-sm font-bold text-[var(--color-on-secondary-fixed)];
	}

	.area-detail-list {
		@apply mt-5 grid grid-cols-1 gap-4;
	}

	.area-detail-card {
		@apply flex flex-col gap-4 rounded-lg bg-[var(--color-surface-container-low)] p-4;
	}

	.area-detail-card h3 {
		@apply m-0 text-[18px] leading-[1.3] font-extrabold text-[var(--color-primary)];
	}

	.area-detail-block strong,
	.checklist-summary-row strong {
		@apply block text-sm leading-[1.3] font-extrabold text-[var(--color-primary)];
	}

	.area-detail-block p,
	.area-detail-block ul,
	.evidence-list,
	.priority-list,
	.checklist-summary-row p {
		@apply mt-2 mb-0;
	}

	.area-detail-block ul,
	.evidence-list {
		@apply flex list-none flex-col gap-1.5 p-0;
	}

	.area-detail-block li,
	.evidence-list li {
		@apply relative pl-4 text-[15px] leading-[1.5];
	}

	.area-detail-block li::before,
	.evidence-list li::before {
		position: absolute;
		top: 0.66em;
		left: 0;
		width: 5px;
		height: 5px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--color-secondary) 58%, transparent);
		content: '';
	}

	.checklist-summary-list {
		@apply mt-6 grid grid-cols-2 gap-x-5 gap-y-3;
	}

	.checklist-summary-row {
		@apply border-b pb-3;
		border-color: var(--color-outline-variant);
	}

	.checklist-summary-row p {
		@apply text-[15px] leading-[1.45];
	}

	.priority-list {
		@apply flex flex-col gap-2 pl-5;
	}

	.priority-list li {
		@apply pl-1 text-[15px] leading-[1.5];
	}

	.priority-list li::marker {
		@apply font-extrabold text-[var(--color-secondary)];
	}

	.recommendation-grid h3 {
		@apply m-0 text-[18px] leading-[1.3] font-extrabold text-[var(--color-primary)];
	}

	.list-label {
		@apply mt-6 mb-0 text-sm leading-[1.3] font-extrabold tracking-normal text-[var(--color-primary)];
	}

	.recommendation-grid ul,
	.parent-list,
	.follow-up-list {
		@apply mt-3 mb-0 flex list-none flex-col gap-1.5 p-0;
	}

	.parent-list,
	.follow-up-list {
		@apply gap-2;
	}

	.recommendation-grid li,
	.parent-list li,
	.follow-up-list li {
		@apply relative pl-4 text-[15px] leading-[1.5];
	}

	.recommendation-grid li::before,
	.parent-list li::before,
	.follow-up-list li::before {
		position: absolute;
		top: 0.66em;
		left: 0;
		width: 5px;
		height: 5px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--color-secondary) 58%, transparent);
		content: '';
	}

	.support-copy {
		@apply mt-6 flex w-full items-start gap-3 rounded-lg bg-[var(--color-tertiary-fixed)] p-4 font-semibold text-[var(--color-tertiary)];
	}

	.support-copy :global(svg) {
		@apply mt-0.5 shrink-0;
	}

	.follow-up-card {
		@apply border-dashed;
	}

	.action-state-card {
		@apply max-w-[780px];
	}

	.status-label {
		@apply mb-2 text-sm leading-[1.2] font-extrabold text-[var(--color-secondary)];
	}

	.state-actions {
		@apply mt-6 flex flex-wrap gap-3;
	}

	.primary-action,
	.secondary-action {
		@apply inline-flex min-h-11 items-center justify-center rounded-lg px-5 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60;
	}

	.primary-action {
		@apply border-0 bg-[var(--color-primary)] text-[var(--color-on-primary)];
	}

	.primary-action:hover:not(:disabled) {
		@apply bg-[var(--color-primary-container)];
	}

	.secondary-action {
		@apply border bg-transparent text-[var(--color-error)];
		border-color: color-mix(in srgb, var(--color-error) 45%, transparent);
	}

	.secondary-action:hover:not(:disabled) {
		@apply bg-[var(--color-error-container)];
	}

	.export-action {
		@apply gap-2 text-[var(--color-primary)];
		border-color: var(--color-outline-variant);
	}

	.export-action:hover:not(:disabled) {
		@apply bg-[var(--color-surface-container-low)];
	}

	@media (max-width: 1100px) {
		.analysis-layout,
		.metric-grid,
		.recommendation-grid,
		.checklist-summary-list {
			@apply grid-cols-1;
		}

		.result-list {
			@apply static;
		}
	}

	@media (max-width: 760px) {
		.page-header {
			@apply flex-col;
		}
	}
</style>
