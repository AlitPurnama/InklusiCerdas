<script lang="ts">
	import { resolve } from '$app/paths';
	import AppShell from '$lib/components/app-shell/AppShell.svelte';
	import { ArrowRight, BarChart3, ClipboardCheck, FileText, PlusCircle } from 'lucide-svelte';

	type ReportStats = {
		totalCount: number;
		draftCount: number;
		readyCount: number;
		analyzedCount: number;
	};

	type ReportScreening = {
		id: string;
		shortId: string;
		displayName: string;
		status: 'draft' | 'ready' | 'selesai';
		statusLabel: 'Draft' | 'Siap Dianalisis' | 'Sudah Dianalisis';
		dateLabel: string;
		actionLabel: string;
		actionHref: string;
	};

	let { data } = $props<{
		data: {
			report: {
				stats: ReportStats;
				analyzedPercentage: number;
				draftRemainingCount: number;
				readyPendingCount: number;
				screenings: ReportScreening[];
			};
			loadError: string;
		};
	}>();

	const report = $derived(data.report);
	const stats = $derived(report.stats);
	const summaryCards = $derived([
		{ label: 'Total Screening', value: stats.totalCount },
		{ label: 'Draft', value: stats.draftCount },
		{ label: 'Siap Dianalisis', value: stats.readyCount },
		{ label: 'Sudah Dianalisis', value: stats.analyzedCount }
	]);
</script>

<AppShell active="Laporan">
	<section class="report-page" aria-labelledby="report-title">
		<header class="page-header">
			<div>
				<p>Laporan Screening</p>
				<h1 id="report-title">Laporan Screening</h1>
				<span>Ringkasan data screening awal dan status analisis.</span>
			</div>
			<a class="new-link" href={resolve('/screening/baru')}>
				<PlusCircle size={18} strokeWidth={2} />
				<span>Mulai Screening Baru</span>
			</a>
		</header>

		{#if data.loadError}
			<div class="notice notice--error">{data.loadError}</div>
		{/if}

		<div class="summary-grid" aria-label="Ringkasan laporan">
			{#each summaryCards as card (card.label)}
				<article class="summary-card">
					<span>{card.label}</span>
					<strong>{card.value}</strong>
				</article>
			{/each}
		</div>

		<section class="recap-card" aria-labelledby="recap-title">
			<div class="section-title">
				<span aria-hidden="true"><BarChart3 size={22} strokeWidth={2} /></span>
				<div>
					<h2 id="recap-title">Rekap Status</h2>
					<p>Status proses screening berdasarkan data database.</p>
				</div>
			</div>

			<div class="recap-grid">
				<div>
					<span>Sudah Dianalisis</span>
					<strong>{report.analyzedPercentage}%</strong>
				</div>
				<div>
					<span>Draft belum selesai</span>
					<strong>{report.draftRemainingCount}</strong>
				</div>
				<div>
					<span>Siap Dianalisis</span>
					<strong>{report.readyPendingCount}</strong>
				</div>
			</div>
		</section>

		<section class="screening-section" aria-labelledby="recent-title">
			<div class="section-title">
				<span aria-hidden="true"><ClipboardCheck size={22} strokeWidth={2} /></span>
				<div>
					<h2 id="recent-title">Daftar Screening Terbaru</h2>
					<p>Data identitas ditampilkan terbatas untuk menjaga privasi.</p>
				</div>
			</div>

			{#if report.screenings.length}
				<div class="screening-table-wrap">
					<table class="screening-table">
						<thead>
							<tr>
								<th>Nama Tampilan</th>
								<th>Short ID</th>
								<th>Status</th>
								<th>Tanggal</th>
								<th>Aksi</th>
							</tr>
						</thead>
						<tbody>
							{#each report.screenings as screening (screening.id)}
								<tr>
									<td>{screening.displayName}</td>
									<td>{screening.shortId}</td>
									<td>
										<span class={`status-chip status-chip--${screening.status}`}>
											<span aria-hidden="true"></span>
											{screening.statusLabel}
										</span>
									</td>
									<td>{screening.dateLabel}</td>
									<td>
										<a class="table-action" href={resolve(screening.actionHref as '/')}>
											<span>{screening.actionLabel}</span>
											<ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
										</a>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{:else}
				<div class="empty-state">
					<span aria-hidden="true"><FileText size={28} strokeWidth={1.9} /></span>
					<h2>Belum ada data screening</h2>
					<p>Mulai screening baru untuk membuat laporan ringkas dari database.</p>
					<a class="empty-action" href={resolve('/screening/baru')}>Mulai Screening Baru</a>
				</div>
			{/if}
		</section>
	</section>
</AppShell>

<style lang="postcss">
	@reference "tailwindcss";

	.report-page {
		@apply flex flex-col gap-8;
	}

	.page-header {
		@apply flex items-start justify-between gap-6;
	}

	.page-header p {
		@apply m-0 text-base leading-[1.2] font-semibold text-[var(--color-secondary)];
	}

	h1 {
		@apply mt-2 mb-0 text-[32px] leading-[1.2] font-bold text-[var(--color-primary)];
	}

	.page-header > div > span {
		@apply mt-3 block text-base leading-[1.5] text-[var(--color-on-surface-variant)];
	}

	.new-link,
	.empty-action,
	.table-action {
		@apply inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--color-primary)] px-5 text-sm font-bold text-[var(--color-on-primary)];
	}

	.notice {
		@apply rounded-lg border px-5 py-4 text-sm leading-[1.5] font-semibold;
	}

	.notice--error {
		@apply bg-[var(--color-error-container)] text-[var(--color-on-error-container)];
		border-color: color-mix(in srgb, var(--color-error) 35%, transparent);
	}

	.summary-grid {
		@apply grid grid-cols-4 gap-5;
	}

	.summary-card,
	.recap-card,
	.screening-section {
		@apply rounded-lg border bg-[var(--color-surface-container-lowest)] shadow-[var(--shadow-card)];
		border-color: var(--color-outline-variant);
	}

	.summary-card {
		@apply min-h-[134px] px-5 py-6;
	}

	.summary-card span {
		@apply block text-sm leading-[1.3] font-bold text-[#4d5c73];
	}

	.summary-card strong {
		@apply mt-5 block text-[38px] leading-none font-bold text-black;
	}

	.recap-card,
	.screening-section {
		@apply p-6;
	}

	.section-title {
		@apply flex items-start gap-4;
	}

	.section-title > span {
		@apply grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--color-secondary-fixed)] text-[var(--color-secondary)];
	}

	h2 {
		@apply m-0 text-[22px] leading-[1.25] font-bold text-[var(--color-primary)];
	}

	.section-title p {
		@apply mt-1 mb-0 text-sm leading-[1.45] text-[var(--color-on-surface-variant)];
	}

	.recap-grid {
		@apply mt-6 grid grid-cols-3 gap-4;
	}

	.recap-grid div {
		@apply rounded-lg bg-[var(--color-surface-container-low)] p-5;
	}

	.recap-grid span {
		@apply block text-sm leading-[1.3] text-[var(--color-on-surface-variant)];
	}

	.recap-grid strong {
		@apply mt-3 block text-[32px] leading-none font-bold text-[var(--color-primary)];
	}

	.screening-table-wrap {
		@apply mt-6 w-full overflow-x-auto;
	}

	.screening-table {
		@apply w-full min-w-[760px] border-collapse text-left text-sm;
	}

	.screening-table th {
		@apply border-b px-4 py-3 text-xs leading-[1.3] font-bold tracking-normal text-[var(--color-on-surface-variant)] uppercase;
		border-color: var(--color-outline-variant);
	}

	.screening-table td {
		@apply border-b px-4 py-4 align-middle text-[var(--color-on-surface)];
		border-color: color-mix(in srgb, var(--color-outline-variant) 70%, transparent);
	}

	.status-chip {
		@apply inline-flex min-h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs leading-none font-semibold;
	}

	.status-chip span {
		@apply h-1.5 w-1.5 rounded-full;
	}

	.status-chip--draft {
		@apply bg-[var(--color-tertiary-fixed)] text-[#a15f14];
	}

	.status-chip--draft span {
		@apply bg-[#f3a447];
	}

	.status-chip--ready {
		@apply bg-[var(--color-secondary-fixed)] text-[var(--color-secondary)];
	}

	.status-chip--ready span {
		@apply bg-[var(--color-secondary)];
	}

	.status-chip--selesai {
		@apply bg-[#c8f8cf] text-[#2f8042];
	}

	.status-chip--selesai span {
		@apply bg-[#5cbf70];
	}

	.table-action {
		@apply min-h-9 rounded-md bg-transparent px-3 text-[var(--color-primary)];
		border: 1px solid var(--color-outline-variant);
	}

	.empty-state {
		@apply mt-6 flex flex-col items-center rounded-lg border bg-[var(--color-surface-container-low)] px-6 py-10 text-center;
		border-color: var(--color-outline-variant);
	}

	.empty-state > span {
		@apply grid h-14 w-14 place-items-center rounded-full bg-[var(--color-secondary-fixed)] text-[var(--color-secondary)];
	}

	.empty-state h2 {
		@apply mt-4;
	}

	.empty-state p {
		@apply mt-2 mb-0 max-w-[460px] text-sm leading-[1.5] text-[var(--color-on-surface-variant)];
	}

	.empty-action {
		@apply mt-5;
	}

	@media (max-width: 980px) {
		.summary-grid,
		.recap-grid {
			@apply grid-cols-2;
		}
	}

	@media (max-width: 720px) {
		.page-header {
			@apply flex-col;
		}

		.new-link {
			@apply w-full;
		}

		.summary-grid,
		.recap-grid {
			@apply grid-cols-1;
		}

		.recap-card,
		.screening-section {
			@apply p-5;
		}
	}
</style>
