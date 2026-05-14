<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { env } from '$env/dynamic/public';
	import AppShell from '$lib/components/app-shell/AppShell.svelte';
	import {
		Accessibility,
		Activity,
		ArrowLeft,
		ArrowRight,
		Brain,
		CheckCircle2,
		ChevronDown,
		ClipboardCheck,
		ClipboardList,
		Download,
		Ear,
		Eye,
		Hand,
		PlayCircle,
		Puzzle,
		Save,
		UserRound
	} from 'lucide-svelte';
	import {
		allScreeningSections,
		motoricSections,
		observationSections,
		type ScreeningResponse,
		type ScreeningSection
	} from '$lib/screening/instruments';
	import type {
		ScreeningDbStatus,
		ScreeningDraftPayload,
		StudentIdentity
	} from '$lib/screening/types';

	type StepId = 1 | 2 | 3 | 4;

	const steps = [
		{ id: 1, label: 'Identitas' },
		{ id: 2, label: 'Checklist' },
		{ id: 3, label: 'Motorik' },
		{ id: 4, label: 'Ringkasan' }
	] satisfies Array<{ id: StepId; label: string }>;

	const responseOptions = [
		{ value: 'yes', label: 'Ya' },
		{ value: 'no', label: 'Tidak' },
		{ value: 'unobserved', label: 'Belum Diobservasi' }
	] satisfies Array<{ value: ScreeningResponse; label: string }>;
	const motoricResponseOptions = [
		{ value: 'yes', label: 'Mampu' },
		{ value: 'no', label: 'Belum Mampu' },
		{ value: 'unobserved', label: 'Belum Diobservasi' }
	] satisfies Array<{ value: ScreeningResponse; label: string }>;
	const enableScreeningExport = env.PUBLIC_ENABLE_SCREENING_EXPORT === 'true';

	type ScreeningFormDraft = {
		id: string;
		status: ScreeningDbStatus;
		payload: ScreeningDraftPayload;
	};

	let { data = {} } = $props<{ data?: { draft?: ScreeningFormDraft | null } }>();

	function getLoadedDraft() {
		return data.draft ?? null;
	}

	const loadedDraft = getLoadedDraft();
	const initialPayload = loadedDraft?.payload ?? null;
	const defaultIdentity: StudentIdentity = {
		registrationNumber: '',
		name: '',
		birthPlace: '',
		birthDate: '',
		gender: '',
		address: '',
		guardianName: '',
		schoolYear: '2025/2026',
		screeningDate: new Date().toISOString().slice(0, 10)
	};
	const defaultResponses = Object.fromEntries(
		allScreeningSections.flatMap((section) =>
			section.items.map((item) => [item.id, 'unobserved' satisfies ScreeningResponse])
		)
	) as Record<string, ScreeningResponse>;
	const defaultNotes = Object.fromEntries(
		allScreeningSections.map((section) => [section.id, ''])
	) as Record<string, string>;

	let currentStep = $state<StepId>(1);
	let showIdentityErrors = $state(false);
	let draftSaved = $state(false);
	let screeningSubmitted = $state(false);
	let isSavingDraft = $state(false);
	let isSubmitting = $state(false);
	let savedScreeningId = $state(loadedDraft?.id ?? '');
	let saveError = $state('');

	let identity = $state<StudentIdentity>({
		...defaultIdentity,
		...(initialPayload?.student ?? {})
	});

	let responses = $state<Record<string, ScreeningResponse>>({
		...defaultResponses,
		...(initialPayload?.raw.responses ?? {})
	} as Record<string, ScreeningResponse>);

	let notes = $state<Record<string, string>>({
		...defaultNotes,
		...(initialPayload?.raw.notes ?? {})
	} as Record<string, string>);

	let openSections = $state<Record<string, boolean>>(
		Object.fromEntries(
			allScreeningSections.map((section, index) => [section.id, index === 0])
		) as Record<string, boolean>
	);

	const identityComplete = $derived(
		Boolean(
			identity.name.trim() &&
			identity.birthPlace.trim() &&
			identity.birthDate &&
			identity.gender &&
			identity.address.trim()
		)
	);

	const summary = $derived(calculateSummary(allScreeningSections));
	const observationSummary = $derived(calculateSummary(observationSections));
	const motoricSummary = $derived(calculateSummary(motoricSections));
	const readyForAnalysis = $derived(identityComplete && summary.observed > 0);
	const isBusy = $derived(isSavingDraft || isSubmitting);

	const currentTitle = $derived(
		currentStep === 1
			? 'Langkah 1: Identitas Siswa'
			: currentStep === 2
				? 'Langkah 2: Checklist Hasil Pengamatan'
				: currentStep === 3
					? 'Langkah 3: Asesmen Motorik'
					: 'Langkah 4: Ringkasan Screening'
	);

	const currentDescription = $derived(
		currentStep === 1
			? 'Masukkan data dasar siswa sebelum melakukan observasi.'
			: currentStep === 2
				? 'Berikan penilaian observasi untuk setiap indikator hambatan.'
				: currentStep === 3
					? 'Catat kemampuan motorik kasar dan halus berdasarkan hasil pengamatan.'
					: 'Tinjau hasil screening sebelum disubmit.'
	);

	function calculateSummary(sections: ScreeningSection[]) {
		const itemIds = sections.flatMap((section) => section.items.map((item) => item.id));
		const values = itemIds.map((itemId) => responses[itemId]);

		return {
			total: itemIds.length,
			yes: values.filter((value) => value === 'yes').length,
			no: values.filter((value) => value === 'no').length,
			unobserved: values.filter((value) => value === 'unobserved').length,
			observed: values.filter((value) => value !== 'unobserved').length
		};
	}

	function calculateSectionSummary(section: ScreeningSection) {
		const values = section.items.map((item) => responses[item.id]);

		return {
			yes: values.filter((value) => value === 'yes').length,
			no: values.filter((value) => value === 'no').length,
			unobserved: values.filter((value) => value === 'unobserved').length
		};
	}

	function getIndicatedSections() {
		return allScreeningSections
			.map((section) => ({ section, totals: calculateSectionSummary(section) }))
			.filter(({ totals }) => totals.yes > 0)
			.sort((a, b) => b.totals.yes - a.totals.yes);
	}

	function getResponseLabel(response: ScreeningResponse, type: 'observation' | 'motoric') {
		const options = type === 'motoric' ? motoricResponseOptions : responseOptions;
		return options.find((option) => option.value === response)?.label ?? 'Belum Diobservasi';
	}

	function serializeSections(sections: ScreeningSection[], type: 'observation' | 'motoric') {
		return sections.map((section) => ({
			id: section.id,
			title: section.title,
			note: notes[section.id],
			summary: calculateSectionSummary(section),
			items: section.items.map((item) => {
				const response = responses[item.id];

				return {
					id: item.id,
					text: item.text,
					response,
					responseLabel: getResponseLabel(response, type)
				};
			})
		}));
	}

	function buildExportPayload(): ScreeningDraftPayload {
		return {
			schemaVersion: 'inklusicerdas.screening.v1',
			exportedAt: new Date().toISOString(),
			student: $state.snapshot(identity),
			summary: {
				overall: { ...summary },
				observation: { ...observationSummary },
				motoric: { ...motoricSummary },
				identityComplete,
				readyForAnalysis
			},
			raw: {
				responses: $state.snapshot(responses),
				notes: $state.snapshot(notes)
			},
			sections: {
				observation: serializeSections(observationSections, 'observation'),
				motoric: serializeSections(motoricSections, 'motoric')
			},
			indicatedCategories: getIndicatedSections().map(({ section, totals }) => ({
				id: section.id,
				title: section.title,
				yesCount: totals.yes,
				noCount: totals.no,
				unobservedCount: totals.unobserved
			}))
		};
	}

	function goNext() {
		draftSaved = false;
		screeningSubmitted = false;
		saveError = '';

		if (currentStep === 1 && !identityComplete) {
			showIdentityErrors = true;
			return;
		}

		if (currentStep < 4) {
			currentStep = (currentStep + 1) as StepId;
		}
	}

	function goBack() {
		draftSaved = false;
		screeningSubmitted = false;
		saveError = '';

		if (currentStep > 1) {
			currentStep = (currentStep - 1) as StepId;
		}
	}

	async function persistScreening(status: 'DRAFT' | 'READY') {
		const wasNewDraft = !savedScreeningId;
		const endpoint = savedScreeningId
			? resolve(`/api/screenings/${savedScreeningId}`)
			: resolve('/api/screenings');
		const response = await fetch(endpoint, {
			method: savedScreeningId ? 'PUT' : 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ status, payload: buildExportPayload() })
		});
		const result = (await response.json()) as {
			success: boolean;
			message?: string;
			data?: { id: string };
		};

		if (!response.ok || !result.success || !result.data?.id) {
			throw new Error(result.message || 'Gagal menyimpan draft.');
		}

		savedScreeningId = result.data.id;
		if (status === 'DRAFT' && wasNewDraft) {
			history.replaceState(history.state, '', resolve(`/screening/${result.data.id}/edit`));
		}
		return result.data.id;
	}

	async function saveDraft() {
		if (isBusy) return;

		isSavingDraft = true;
		saveError = '';
		screeningSubmitted = false;

		try {
			await persistScreening('DRAFT');
			draftSaved = true;
		} catch (error) {
			draftSaved = false;
			saveError = error instanceof Error ? error.message : 'Gagal menyimpan draft.';
		} finally {
			isSavingDraft = false;
		}
	}

	function getSubmitValidationError() {
		if (!identityComplete) return 'Lengkapi identitas wajib sebelum menyelesaikan screening.';
		if (summary.observed < 1)
			return 'Isi minimal satu item observasi sebelum menyelesaikan screening.';
		return '';
	}

	async function submitScreening() {
		if (isBusy) return;

		const validationError = getSubmitValidationError();
		if (validationError) {
			showIdentityErrors = true;
			saveError = validationError;
			if (!identityComplete) currentStep = 1;
			return;
		}

		isSubmitting = true;
		saveError = '';
		draftSaved = false;

		try {
			await persistScreening('READY');
			screeningSubmitted = true;
			await goto(resolve('/screening'));
		} catch (error) {
			screeningSubmitted = false;
			saveError = error instanceof Error ? error.message : 'Gagal menyelesaikan screening.';
		} finally {
			isSubmitting = false;
		}
	}

	function toggleSection(sectionId: string) {
		openSections[sectionId] = !openSections[sectionId];
	}

	function exportScreeningJson() {
		const payload = buildExportPayload();
		const blob = new Blob([JSON.stringify(payload, null, 2)], {
			type: 'application/json;charset=utf-8'
		});
		const url = URL.createObjectURL(blob);
		const anchor = document.createElement('a');
		const exportDate = payload.student.screeningDate || new Date().toISOString().slice(0, 10);

		anchor.href = url;
		anchor.download = `screening-${exportDate}.json`;
		document.body.append(anchor);
		anchor.click();
		anchor.remove();
		URL.revokeObjectURL(url);
	}
</script>

<svelte:head>
	<title>Mulai Screening | InklusiCerdas</title>
</svelte:head>

<AppShell active="Mulai Screening">
	<section class="screening-flow" aria-labelledby="screening-flow-title">
		<header class="flow-header">
			<div>
				<p class="eyebrow">Mulai Screening</p>
				<h1 id="screening-flow-title">{currentTitle}</h1>
				<p>{currentDescription}</p>
			</div>

			<div class="stepper" aria-label="Progres screening">
				{#each steps as step, index (step.id)}
					<div class="stepper__item">
						<span
							class:active={step.id === currentStep}
							class:done={step.id < currentStep}
							aria-current={step.id === currentStep ? 'step' : undefined}
						>
							{step.id < currentStep ? '✓' : step.id}
						</span>
						{#if index < steps.length - 1}
							<i class:done={step.id < currentStep}></i>
						{/if}
					</div>
				{/each}
			</div>
		</header>

		{#if currentStep === 1}
			<div class="identity-layout">
				<form class="form-card" aria-label="Identitas siswa">
					<div class="card-title">
						<span class="card-icon"><UserRound size={24} strokeWidth={1.9} /></span>
						<div>
							<h2>Data Calon Siswa</h2>
							<p>Data ini akan dipakai sebagai identitas utama hasil screening.</p>
						</div>
					</div>

					<div class="form-grid">
						<label>
							<span>Nomor Pendaftaran</span>
							<input
								bind:value={identity.registrationNumber}
								type="text"
								placeholder="Contoh: SCR-2026-001"
							/>
						</label>

						<label class:error={showIdentityErrors && !identity.name.trim()}>
							<span>Nama Calon Siswa *</span>
							<input bind:value={identity.name} type="text" placeholder="Masukkan nama lengkap" />
						</label>

						<label class:error={showIdentityErrors && !identity.birthPlace.trim()}>
							<span>Tempat Lahir *</span>
							<input bind:value={identity.birthPlace} type="text" placeholder="Contoh: Sorong" />
						</label>

						<label class:error={showIdentityErrors && !identity.birthDate}>
							<span>Tanggal Lahir *</span>
							<input bind:value={identity.birthDate} type="date" />
						</label>

						<label class:error={showIdentityErrors && !identity.gender}>
							<span>Jenis Kelamin *</span>
							<select bind:value={identity.gender}>
								<option value="">Pilih jenis kelamin</option>
								<option value="Laki-laki">Laki-laki</option>
								<option value="Perempuan">Perempuan</option>
							</select>
						</label>

						<label>
							<span>Nama Orang Tua/Wali</span>
							<input
								bind:value={identity.guardianName}
								type="text"
								placeholder="Masukkan nama wali"
							/>
						</label>

						<label>
							<span>Tahun Pelajaran</span>
							<input bind:value={identity.schoolYear} type="text" />
						</label>

						<label>
							<span>Tanggal Screening</span>
							<input bind:value={identity.screeningDate} type="date" />
						</label>

						<label class="wide" class:error={showIdentityErrors && !identity.address.trim()}>
							<span>Alamat *</span>
							<textarea bind:value={identity.address} rows="4" placeholder="Masukkan alamat siswa"
							></textarea>
						</label>
					</div>

					{#if showIdentityErrors && !identityComplete}
						<p class="form-alert">Lengkapi field wajib sebelum lanjut ke checklist.</p>
					{/if}
				</form>

				<aside class="summary-panel" aria-labelledby="identity-progress">
					<div class="panel-title">
						<span class="panel-icon">
							<ClipboardList size={22} strokeWidth={1.9} />
						</span>
						<h2 id="identity-progress">Kelengkapan Awal</h2>
					</div>
					<div class="completion-state" class:complete={identityComplete}>
						<CheckCircle2 size={22} strokeWidth={2} />
						<span
							>{identityComplete
								? 'Identitas wajib lengkap'
								: 'Identitas wajib belum lengkap'}</span
						>
					</div>
					<p>
						Field bertanda bintang diperlukan agar screening bisa dilanjutkan ke langkah observasi.
					</p>
				</aside>
			</div>
		{:else if currentStep === 2}
			<div class="assessment-list">
				{#each observationSections as section (section.id)}
					{@const totals = calculateSectionSummary(section)}
					<article class="assessment-card">
						<button
							class="assessment-header"
							type="button"
							aria-expanded={openSections[section.id]}
							onclick={() => toggleSection(section.id)}
						>
							<span class="assessment-title">
								<span class="assessment-icon" aria-hidden="true">
									{#if section.icon === 'eye'}
										<Eye size={24} strokeWidth={1.9} />
									{:else if section.icon === 'ear'}
										<Ear size={24} strokeWidth={1.9} />
									{:else if section.icon === 'brain'}
										<Brain size={24} strokeWidth={1.9} />
									{:else if section.icon === 'accessibility'}
										<Accessibility size={24} strokeWidth={1.9} />
									{:else}
										<Puzzle size={24} strokeWidth={1.9} />
									{/if}
								</span>
								<span>{section.title}</span>
							</span>
							<span class="section-count">{totals.yes} Ya</span>
							<ChevronDown
								class={openSections[section.id] ? 'rotated' : ''}
								size={22}
								strokeWidth={2}
								aria-hidden="true"
							/>
						</button>

						{#if openSections[section.id]}
							<div class="assessment-body">
								{#each section.items as item, index (item.id)}
									<div class="check-row">
										<p>{index + 1}. {item.text}</p>
										<div class="response-group" aria-label={`Pilihan untuk ${item.text}`}>
											{#each responseOptions as option (option.value)}
												<label class:checked={responses[item.id] === option.value}>
													<input
														bind:group={responses[item.id]}
														name={item.id}
														type="radio"
														value={option.value}
													/>
													<span>{option.label}</span>
												</label>
											{/each}
										</div>
									</div>
								{/each}

								<label class="notes-field">
									<span>Catatan Tambahan (Opsional)</span>
									<textarea
										bind:value={notes[section.id]}
										rows="4"
										placeholder="Tuliskan catatan observasi spesifik di sini..."
									></textarea>
								</label>
							</div>
						{/if}
					</article>
				{/each}
			</div>
		{:else if currentStep === 3}
			<div class="assessment-list">
				{#each motoricSections as section (section.id)}
					{@const totals = calculateSectionSummary(section)}
					<article class="assessment-card">
						<button
							class="assessment-header"
							type="button"
							aria-expanded={openSections[section.id]}
							onclick={() => toggleSection(section.id)}
						>
							<span class="assessment-title">
								<span class="assessment-icon" aria-hidden="true">
									{#if section.icon === 'activity'}
										<Activity size={24} strokeWidth={1.9} />
									{:else}
										<Hand size={24} strokeWidth={1.9} />
									{/if}
								</span>
								<span>{section.title}</span>
							</span>
							<span class="section-count">{totals.yes} Mampu · {totals.no} Belum Mampu</span>
							<ChevronDown
								class={openSections[section.id] ? 'rotated' : ''}
								size={22}
								strokeWidth={2}
								aria-hidden="true"
							/>
						</button>

						{#if openSections[section.id]}
							<div class="assessment-body">
								{#each section.items as item, index (item.id)}
									<div class="check-row">
										<p>{index + 1}. {item.text}</p>
										<div class="response-group" aria-label={`Pilihan untuk ${item.text}`}>
											{#each motoricResponseOptions as option (option.value)}
												<label class:checked={responses[item.id] === option.value}>
													<input
														bind:group={responses[item.id]}
														name={item.id}
														type="radio"
														value={option.value}
													/>
													<span>{option.label}</span>
												</label>
											{/each}
										</div>
									</div>
								{/each}

								<label class="notes-field">
									<span>Catatan Tambahan (Opsional)</span>
									<textarea
										bind:value={notes[section.id]}
										rows="4"
										placeholder="Tuliskan catatan asesmen motorik di sini..."
									></textarea>
								</label>
							</div>
						{/if}
					</article>
				{/each}
			</div>
		{:else}
			<div class="review-layout">
				<section class="review-card" aria-labelledby="review-student">
					<div class="card-title">
						<span class="card-icon"><UserRound size={24} strokeWidth={1.9} /></span>
						<div>
							<h2 id="review-student">Identitas Siswa</h2>
							<p>
								Ringkasan ini tidak menampilkan alamat, tempat lahir, atau tanggal lahir lengkap.
							</p>
						</div>
					</div>

					<div class="identity-summary">
						<div>
							<span>Nama</span>
							<strong>{identity.name || '-'}</strong>
						</div>
						<div>
							<span>Nomor Pendaftaran</span>
							<strong>{identity.registrationNumber || '-'}</strong>
						</div>
						<div>
							<span>Tahun Pelajaran</span>
							<strong>{identity.schoolYear || '-'}</strong>
						</div>
						<div>
							<span>Jenis Kelamin</span>
							<strong>{identity.gender || '-'}</strong>
						</div>
						<div class="wide">
							<span>Tanggal Screening</span>
							<strong>{identity.screeningDate || '-'}</strong>
						</div>
					</div>
				</section>

				<section class="review-card" aria-labelledby="review-result">
					<div class="card-title">
						<span class="card-icon"><ClipboardCheck size={24} strokeWidth={1.9} /></span>
						<div>
							<h2 id="review-result">Ringkasan Hasil</h2>
							<p>Ringkasan dihitung otomatis dari checklist pengamatan dan asesmen motorik.</p>
						</div>
					</div>

					<div class="metric-grid">
						<div class="metric-card">
							<span>Tampak / Mampu</span>
							<strong>{summary.yes}</strong>
						</div>
						<div class="metric-card">
							<span>Tidak Tampak / Belum Mampu</span>
							<strong>{summary.no}</strong>
						</div>
						<div class="metric-card">
							<span>Belum Diobservasi</span>
							<strong>{summary.unobserved}</strong>
						</div>
						<div class="metric-card">
							<span>Sudah Diamati</span>
							<strong>{summary.observed}/{summary.total}</strong>
						</div>
					</div>

					<div class="summary-split">
						<div>
							<h3>Checklist Pengamatan</h3>
							<p>
								{observationSummary.yes} Ya, {observationSummary.no} Tidak, {observationSummary.unobserved}
								belum diobservasi
							</p>
						</div>
						<div>
							<h3>Asesmen Motorik</h3>
							<p>
								{motoricSummary.yes} mampu, {motoricSummary.no} belum mampu,
								{motoricSummary.unobserved} belum diobservasi
							</p>
						</div>
					</div>
				</section>

				<section class="review-card" aria-labelledby="review-indications">
					<div class="card-title">
						<span class="card-icon"><PlayCircle size={24} strokeWidth={1.9} /></span>
						<div>
							<h2 id="review-indications">Area Teramati</h2>
							<p>
								Area observasi diurutkan dari indikator Ya, sedangkan motorik dari tugas yang mampu
								dilakukan.
							</p>
						</div>
					</div>

					<div class="indication-list">
						{#each getIndicatedSections() as indicated (indicated.section.id)}
							<div>
								<strong>{indicated.section.title}</strong>
								<span
									>{indicated.section.id.startsWith('motorik-')
										? `${indicated.totals.yes} tugas mampu`
										: `${indicated.totals.yes} indikator Ya`}</span
								>
							</div>
						{:else}
							<p class="empty-copy">Belum ada kategori dengan jawaban Ya.</p>
						{/each}
					</div>
				</section>
			</div>
		{/if}

		{#if draftSaved || screeningSubmitted || saveError}
			<div class="flow-feedback" aria-live="polite">
				{#if draftSaved}
					<p class="success-alert">Draft screening tersimpan ke database.</p>
				{/if}

				{#if screeningSubmitted}
					<p class="success-alert">Screening berhasil disubmit.</p>
				{/if}

				{#if saveError}
					<p class="error-alert">{saveError}</p>
				{/if}
			</div>
		{/if}

		{#if enableScreeningExport && currentStep === 4}
			<p class="export-warning">
				File JSON dapat berisi data identitas dan hasil screening. Gunakan hanya untuk kebutuhan
				internal dan jangan dibagikan sembarangan.
			</p>
		{/if}

		<footer class="flow-actions">
			{#if currentStep === 1}
				<a class="secondary-action" href={resolve('/screening')}>
					<ArrowLeft size={22} strokeWidth={2} />
					<span>Kembali ke Daftar</span>
				</a>
			{:else}
				<button class="secondary-action" type="button" onclick={goBack}>
					<ArrowLeft size={22} strokeWidth={2} />
					<span>Kembali</span>
				</button>
			{/if}

			<div class="action-group">
				<button class="ghost-action" type="button" disabled={isBusy} onclick={saveDraft}>
					<Save size={21} strokeWidth={2} />
					<span>{isSavingDraft ? 'Menyimpan...' : 'Simpan Draft'}</span>
				</button>

				{#if currentStep < 4}
					<button class="primary-action" type="button" onclick={goNext}>
						<span
							>{currentStep === 1
								? 'Lanjut ke Checklist'
								: currentStep === 2
									? 'Simpan & Lanjut ke Motorik'
									: 'Lanjut ke Ringkasan'}</span
						>
						<ArrowRight size={22} strokeWidth={2} />
					</button>
				{:else}
					{#if enableScreeningExport}
						<button class="ghost-action" type="button" onclick={exportScreeningJson}>
							<Download size={21} strokeWidth={2} />
							<span>Unduh JSON Screening</span>
						</button>
					{/if}

					<button class="primary-action" type="button" disabled={isBusy} onclick={submitScreening}>
						<PlayCircle size={22} strokeWidth={2} />
						<span>{isSubmitting ? 'Menyelesaikan...' : 'Selesaikan Screening'}</span>
					</button>
				{/if}
			</div>
		</footer>
	</section>
</AppShell>

<style lang="postcss">
	@reference "tailwindcss";

	.screening-flow {
		@apply flex flex-col gap-8;
	}

	.flow-header {
		@apply flex items-start justify-between gap-8;
	}

	.eyebrow {
		@apply mb-2 text-base leading-[1.2] font-semibold text-[var(--color-secondary)];
	}

	h1 {
		@apply m-0 text-[40px] leading-[1.2] font-bold tracking-normal text-[var(--color-primary)];
	}

	.flow-header p:not(.eyebrow) {
		@apply mt-3 mb-0 max-w-[880px] text-[20px] leading-[1.55] text-[var(--color-on-surface-variant)];
	}

	.stepper {
		@apply mt-4 flex shrink-0 items-center rounded-full bg-[var(--color-surface-container-low)] px-5 py-3;
	}

	.stepper__item {
		@apply flex items-center;
	}

	.stepper span {
		@apply grid h-9 w-9 place-items-center rounded-full bg-[var(--color-surface-container-highest)] text-base leading-none font-bold text-[var(--color-on-surface-variant)];
	}

	.stepper span.active,
	.stepper span.done {
		@apply bg-[var(--color-secondary)] text-[var(--color-on-secondary)];
	}

	.stepper i {
		@apply mx-3 h-1 w-12 rounded-full bg-[var(--color-surface-container-highest)];
	}

	.stepper i.done {
		@apply bg-[var(--color-secondary)];
	}

	.identity-layout,
	.review-layout {
		@apply grid items-start gap-7;
		grid-template-columns: minmax(0, 1fr) 360px;
	}

	.review-layout {
		grid-template-columns: minmax(0, 1fr) 420px;
	}

	.form-card,
	.summary-panel,
	.review-card,
	.assessment-card {
		@apply rounded-xl border bg-[var(--color-surface-container-lowest)] shadow-[var(--shadow-card)];
		border-color: var(--color-outline-variant);
	}

	.form-card,
	.review-card {
		@apply p-7;
	}

	.summary-panel {
		@apply sticky top-[79px] p-6;
	}

	.card-title,
	.panel-title {
		@apply flex items-start gap-4;
	}

	.card-icon,
	.panel-icon {
		@apply grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[var(--color-secondary-fixed)] text-[var(--color-secondary)];
	}

	.card-title h2,
	.panel-title h2,
	.review-card h2 {
		@apply m-0 text-[24px] leading-[1.25] font-bold text-[var(--color-primary)];
	}

	.card-title p,
	.summary-panel p,
	.review-card p {
		@apply mt-1 mb-0 text-base leading-[1.5] text-[var(--color-on-surface-variant)];
	}

	.form-grid {
		@apply mt-8 grid grid-cols-2 gap-5;
	}

	label {
		@apply flex flex-col gap-2;
	}

	label span,
	.notes-field span {
		@apply text-base leading-[1.25] font-semibold text-[var(--color-primary)];
	}

	input,
	select,
	textarea {
		@apply min-h-14 rounded-lg border bg-[var(--color-surface-container-lowest)] px-4 text-[18px] leading-[1.4] text-[var(--color-on-surface)] transition outline-none;
		border-color: var(--color-outline-variant);
	}

	textarea {
		@apply resize-y py-3;
	}

	input:focus,
	select:focus,
	textarea:focus {
		@apply ring-2 ring-[var(--color-secondary-fixed-dim)];
		border-color: var(--color-secondary);
	}

	label.error input,
	label.error select,
	label.error textarea {
		border-color: var(--color-error);
	}

	.wide {
		@apply col-span-2;
	}

	.form-alert {
		@apply mt-5 rounded-lg bg-[var(--color-error-container)] px-4 py-3 text-base leading-[1.4] font-semibold text-[var(--color-on-error-container)];
	}

	.completion-state {
		@apply mt-6 flex items-center gap-3 rounded-lg bg-[var(--color-tertiary-fixed)] px-4 py-3 text-base font-semibold text-[var(--color-tertiary)];
	}

	.completion-state.complete {
		@apply bg-[var(--color-secondary-fixed)] text-[var(--color-secondary)];
	}

	.assessment-list {
		@apply flex flex-col gap-6;
	}

	.assessment-card {
		@apply overflow-hidden;
	}

	.assessment-header {
		@apply flex min-h-[104px] w-full cursor-pointer items-center gap-5 border-0 bg-[var(--color-surface-container-lowest)] px-8 text-left text-[var(--color-primary)];
	}

	.assessment-header:hover {
		@apply bg-[var(--color-surface-container-low)];
	}

	.assessment-title {
		@apply flex min-w-0 flex-1 items-center gap-4 text-[30px] leading-[1.2] font-bold;
	}

	.assessment-icon {
		@apply grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--color-secondary-fixed)] text-[var(--color-secondary)];
	}

	.section-count {
		@apply rounded-full bg-[var(--color-surface-container)] px-4 py-2 text-sm font-bold text-[var(--color-secondary)];
	}

	.assessment-header :global(svg.rotated) {
		transform: rotate(180deg);
	}

	.assessment-body {
		@apply border-t px-8 py-7;
		border-color: var(--color-outline-variant);
	}

	.check-row {
		@apply grid items-center gap-6 border-b py-5;
		grid-template-columns: minmax(0, 1fr) minmax(520px, 0.9fr);
		border-color: color-mix(in srgb, var(--color-outline-variant) 65%, transparent);
	}

	.check-row:first-child {
		@apply pt-0;
	}

	.check-row p {
		@apply m-0 text-[20px] leading-[1.55] text-[var(--color-on-surface)];
	}

	.response-group {
		@apply flex flex-wrap justify-end gap-3;
	}

	.response-group label {
		@apply min-h-14 cursor-pointer flex-row items-center gap-3 rounded-lg bg-[var(--color-surface-container-low)] px-4 text-[18px] leading-none font-semibold text-[var(--color-on-surface)];
	}

	.response-group input {
		@apply h-6 min-h-0 w-6 rounded-full border-[1.5px] p-0 text-[var(--color-secondary)] focus:ring-[var(--color-secondary-fixed-dim)];
	}

	.response-group label.checked {
		@apply bg-[var(--color-secondary-fixed)] text-[var(--color-on-secondary-fixed)];
	}

	.notes-field {
		@apply mt-6;
	}

	.identity-summary {
		@apply mt-7 grid grid-cols-2 gap-4;
	}

	.identity-summary div,
	.metric-card,
	.summary-split div,
	.indication-list div {
		@apply min-w-0 rounded-lg bg-[var(--color-surface-container-low)] p-4;
	}

	.identity-summary span,
	.metric-card span,
	.indication-list span {
		@apply block text-sm leading-[1.3] font-semibold text-[var(--color-on-surface-variant)];
	}

	.identity-summary strong,
	.metric-card strong,
	.indication-list strong {
		@apply mt-2 block text-[19px] leading-[1.35] font-bold break-words text-[var(--color-primary)];
	}

	.metric-grid {
		@apply mt-7 grid grid-cols-2 gap-4;
	}

	.metric-card strong {
		@apply text-[32px] leading-none;
	}

	.summary-split {
		@apply mt-5 grid grid-cols-2 gap-4;
	}

	.summary-split h3 {
		@apply m-0 text-[19px] leading-[1.3] font-bold text-[var(--color-primary)];
	}

	.indication-list {
		@apply mt-7 flex flex-col gap-3;
	}

	.empty-copy {
		@apply rounded-lg bg-[var(--color-surface-container-low)] p-4;
	}

	.flow-feedback {
		@apply flex flex-col gap-3;
	}

	.flow-feedback .success-alert,
	.flow-feedback .error-alert {
		@apply mt-0;
	}

	.success-alert {
		@apply mt-5 rounded-lg bg-[var(--color-secondary-fixed)] px-4 py-3 text-base leading-[1.4] font-semibold text-[var(--color-on-secondary-fixed)];
	}

	.error-alert {
		@apply mt-5 rounded-lg bg-[var(--color-error-container)] px-4 py-3 text-base leading-[1.4] font-semibold text-[var(--color-on-error-container)];
	}

	.export-warning {
		@apply m-0 rounded-lg border bg-[var(--color-tertiary-fixed)] px-4 py-3 text-sm leading-[1.5] font-semibold text-[var(--color-tertiary)];
		border-color: color-mix(in srgb, var(--color-tertiary) 28%, transparent);
	}

	.flow-actions {
		@apply flex items-center justify-between gap-5 border-t pt-7;
		border-color: var(--color-outline-variant);
	}

	.action-group {
		@apply flex flex-wrap justify-end gap-4;
	}

	.secondary-action,
	.ghost-action,
	.primary-action {
		@apply inline-flex min-h-14 items-center justify-center gap-3 rounded-lg px-7 text-[18px] leading-none font-bold transition-colors;
	}

	.secondary-action,
	.ghost-action {
		@apply border bg-transparent text-[var(--color-primary)];
		border-color: var(--color-outline);
	}

	.ghost-action:disabled {
		@apply cursor-not-allowed opacity-60;
	}

	.secondary-action:hover,
	.ghost-action:hover {
		@apply bg-[var(--color-surface-container-low)];
	}

	.primary-action {
		@apply cursor-pointer border-0 bg-[var(--color-primary)] text-[var(--color-on-primary)];
	}

	.primary-action:hover {
		@apply bg-[var(--color-primary-container)];
	}

	.primary-action:disabled {
		@apply cursor-not-allowed bg-[var(--color-surface-container-highest)] text-[var(--color-outline)];
	}

	@media (max-width: 1280px) {
		.identity-layout,
		.review-layout {
			@apply grid-cols-1;
		}

		.summary-panel {
			@apply static;
		}

		.check-row {
			@apply grid-cols-1;
		}

		.response-group {
			@apply justify-start;
		}
	}

	@media (max-width: 760px) {
		.flow-header,
		.flow-actions,
		.action-group {
			@apply flex-col items-stretch;
		}

		h1 {
			@apply text-[32px];
		}

		.stepper {
			@apply w-full justify-center;
		}

		.stepper i {
			@apply w-6;
		}

		.form-grid,
		.metric-grid,
		.summary-split,
		.identity-summary {
			@apply grid-cols-1;
		}

		.wide {
			@apply col-span-1;
		}

		.assessment-header,
		.assessment-body {
			@apply px-5;
		}

		.assessment-title {
			@apply text-[24px];
		}

		.response-group label,
		.secondary-action,
		.ghost-action,
		.primary-action {
			@apply w-full;
		}
	}
</style>
