<script lang="ts">
	import { resolve } from '$app/paths';
	import AppShell from '$lib/components/app-shell/AppShell.svelte';
	import { CalendarClock, ClipboardCheck, File, Folder, PlusCircle } from 'lucide-svelte';

	type DashboardStats = {
		totalCount: number;
		draftCount: number;
		readyCount: number;
		analyzedCount: number;
	};

	type Activity = {
		id: string;
		title: string;
		meta: string;
		tone: 'amber' | 'teal' | 'blue';
	};

	type LatestDraft = {
		actionHref: string;
		displayName: string;
		shortId: string;
	} | null;

	let { data } = $props<{
		data: {
			stats: DashboardStats;
			activities: Activity[];
			latestDraft: LatestDraft;
			loadError: string;
			authUser?: {
				name?: string;
				email?: string;
			} | null;
		};
	}>();

	const userName = $derived(data.authUser?.name || data.authUser?.email || 'Pengguna');
	const stats = $derived(data.stats);
	const statCards = $derived([
		{ label: 'Total Screening', value: stats.totalCount, tone: 'blue', icon: 'folder' },
		{ label: 'Draft', value: stats.draftCount, tone: 'amber', icon: 'document' },
		{ label: 'Siap Dianalisis', value: stats.readyCount, tone: 'teal', icon: 'clipboard' },
		{ label: 'Sudah Dianalisis', value: stats.analyzedCount, tone: 'plain', icon: '' }
	]);
	const hasOpenPriority = $derived(stats.readyCount > 0 || stats.draftCount > 0);
</script>

<AppShell active="Dashboard">
	<section class="dashboard" aria-labelledby="dashboard-title">
		<div class="dashboard-grid">
			<div class="dashboard-main">
				<div class="welcome-card">
					<div>
						<h1 id="dashboard-title">Selamat datang, {userName}.</h1>
						<p>Apa yang ingin anda kerjakan hari ini?</p>
					</div>
					<div class="quick-actions" aria-label="Aksi cepat">
						<a class="quick-action" href={resolve('/screening/baru')}>
							<PlusCircle size={21} strokeWidth={2} />
							<span>Mulai Screening<br />Baru</span>
						</a>
						{#if data.latestDraft}
							<a class="quick-action" href={resolve(data.latestDraft.actionHref as '/')}>
								<File size={21} strokeWidth={2} />
								<span>Lanjutkan Draft<br />Terakhir</span>
							</a>
						{:else}
							<button
								class="quick-action quick-action--disabled"
								type="button"
								disabled
								title="Belum ada draft tersimpan"
							>
								<File size={21} strokeWidth={2} />
								<span>Lanjutkan Draft<br />Terakhir</span>
							</button>
						{/if}
					</div>
				</div>

				{#if data.loadError}
					<div class="notice notice--error">{data.loadError}</div>
				{/if}

				<section class="summary" aria-labelledby="summary-title">
					<h2 id="summary-title">Ringkasan Status</h2>
					<div class="stat-grid">
						{#each statCards as stat (stat.label)}
							<article class="stat-card">
								<div class="stat-card__header">
									<h3>{stat.label}</h3>
									{#if stat.icon}
										<span class={`stat-icon stat-icon--${stat.tone}`} aria-hidden="true">
											{#if stat.icon === 'folder'}
												<Folder size={22} strokeWidth={2} />
											{:else if stat.icon === 'document'}
												<File size={22} strokeWidth={2} />
											{:else}
												<ClipboardCheck size={22} strokeWidth={2} />
											{/if}
										</span>
									{/if}
								</div>
								<p>{stat.value}</p>
							</article>
						{/each}
					</div>
				</section>
			</div>

			<aside class="insight-panel" aria-labelledby="insight-title">
				<div class="panel-header">
					<div>
						<p>Prioritas Hari Ini</p>
						<h2 id="insight-title">Aktivitas Terbaru</h2>
					</div>
					<span class="panel-icon" aria-hidden="true">
						<CalendarClock size={22} strokeWidth={2} />
					</span>
				</div>

				<div class="review-card">
					<span>Perlu Dianalisis</span>
					<strong>{stats.readyCount}</strong>
					<p>screening dengan status Siap Dianalisis dari database</p>
				</div>

				<div class="priority-block">
					{#if hasOpenPriority}
						<ul class="priority-list" aria-label="Prioritas screening">
							{#if stats.readyCount > 0}
								<li><strong>{stats.readyCount}</strong> screening Siap Dianalisis</li>
							{/if}
							{#if stats.draftCount > 0}
								<li><strong>{stats.draftCount}</strong> draft perlu dilanjutkan</li>
							{/if}
						</ul>
					{:else}
						<p class="empty-priority">Tidak ada screening yang perlu ditinjau hari ini.</p>
					{/if}

					{#if stats.analyzedCount > 0}
						<p class="analyzed-note">{stats.analyzedCount} screening Sudah Dianalisis.</p>
					{/if}
				</div>

				<ul class="activity-list">
					{#each data.activities as activity (activity.id)}
						<li>
							<span class={`activity-dot activity-dot--${activity.tone}`} aria-hidden="true"></span>
							<div>
								<strong>{activity.title}</strong>
								<p>{activity.meta}</p>
							</div>
						</li>
					{:else}
						<li class="activity-empty">
							<p>Belum ada aktivitas screening tersimpan.</p>
						</li>
					{/each}
				</ul>
			</aside>
		</div>
	</section>
</AppShell>

<style lang="postcss">
	@reference "tailwindcss";

	.dashboard {
		@apply flex flex-col;
	}

	.dashboard-grid {
		@apply grid items-start gap-8;
		grid-template-columns: minmax(0, 1fr) 360px;
	}

	.dashboard-main {
		@apply flex min-w-0 flex-col gap-[52px];
	}

	.welcome-card {
		@apply flex min-h-[161px] items-center justify-between gap-6 rounded-[10px] border bg-[var(--color-surface-container-lowest)] pt-[25px] pr-7 pb-[25px] pl-[21px] shadow-[var(--shadow-card)];
		border-color: var(--color-outline);
	}

	h1 {
		@apply m-0 text-[30px] leading-[1.2] font-bold tracking-normal text-[#00234c];
	}

	.welcome-card p {
		@apply mt-0.5 mb-0 text-base leading-[1.4] text-[var(--color-on-surface)];
	}

	.quick-actions {
		@apply flex gap-[22px];
	}

	.quick-action {
		@apply flex h-[109px] w-[143px] cursor-pointer flex-col items-center justify-center gap-[19px] rounded border-0 bg-[var(--color-primary-container)] text-center text-[13px] leading-[1.15] font-semibold text-[var(--color-on-primary)];
	}

	.quick-action:hover {
		@apply bg-[var(--color-primary)];
	}

	.quick-action--disabled {
		@apply cursor-not-allowed opacity-[0.55];
	}

	.notice {
		@apply rounded-lg border px-5 py-4 text-sm leading-[1.5] font-semibold;
	}

	.notice--error {
		@apply bg-[var(--color-error-container)] text-[var(--color-on-error-container)];
		border-color: color-mix(in srgb, var(--color-error) 35%, transparent);
	}

	.summary {
		@apply flex flex-col gap-4;
	}

	h2 {
		@apply m-0 text-[21px] leading-[1.3] font-bold text-[#00234c];
	}

	.stat-grid {
		@apply grid grid-cols-4 gap-[27px];
	}

	.insight-panel {
		@apply sticky top-[79px] flex flex-col gap-6 rounded-xl border bg-[var(--color-surface-container-lowest)] p-6 shadow-[var(--shadow-card)];
		border-color: var(--color-outline-variant);
	}

	.panel-header {
		@apply flex items-start justify-between gap-4;
	}

	.panel-header p {
		@apply m-0 text-sm leading-[1.3] font-semibold text-[var(--color-secondary)];
	}

	.panel-header h2 {
		@apply mt-1 mb-0 text-[22px] leading-[1.25];
	}

	.panel-icon {
		@apply grid h-11 w-11 flex-[0_0_44px] place-items-center rounded-full bg-[var(--color-secondary-fixed)] text-[var(--color-secondary)];
	}

	.review-card {
		@apply rounded-lg bg-[var(--color-primary-container)] p-5 text-[var(--color-on-primary)];
	}

	.review-card span {
		@apply text-sm leading-[1.2] font-semibold text-[var(--color-on-primary-container)];
	}

	.review-card strong {
		@apply mt-3 block text-[44px] leading-none font-bold;
	}

	.review-card p {
		@apply mt-2 mb-0 text-sm leading-[1.45] text-[var(--color-inverse-on-surface)];
	}

	.priority-block {
		@apply rounded-lg border bg-[var(--color-surface-container-low)] p-4;
		border-color: var(--color-outline-variant);
	}

	.priority-list {
		@apply m-0 flex list-none flex-col gap-2 p-0 text-sm leading-[1.45] text-[var(--color-on-surface-variant)];
	}

	.priority-list strong {
		@apply text-[var(--color-primary)];
	}

	.empty-priority,
	.analyzed-note {
		@apply m-0 text-sm leading-[1.45] text-[var(--color-on-surface-variant)];
	}

	.analyzed-note {
		@apply mt-3 font-semibold text-[var(--color-secondary)];
	}

	.activity-list {
		@apply m-0 flex list-none flex-col gap-4 p-0;
	}

	.activity-list li {
		@apply grid grid-cols-[12px_minmax(0,1fr)] gap-3;
	}

	.activity-list strong {
		@apply block text-sm leading-[1.35] font-semibold text-[var(--color-primary)];
	}

	.activity-list p {
		@apply mt-1 mb-0 text-sm leading-[1.3] text-[var(--color-on-surface-variant)];
	}

	.activity-empty {
		@apply block rounded-lg border bg-[var(--color-surface-container-low)] p-4;
		border-color: var(--color-outline-variant);
	}

	.activity-empty p {
		@apply m-0;
	}

	.activity-dot {
		@apply mt-1.5 h-3 w-3 rounded-full;
	}

	.activity-dot--teal {
		@apply bg-[var(--color-secondary-fixed-dim)];
	}

	.activity-dot--amber {
		@apply bg-[var(--color-tertiary-fixed-dim)];
	}

	.activity-dot--blue {
		@apply bg-[var(--color-primary-fixed-dim)];
	}

	.stat-card {
		@apply min-h-[173px] rounded border bg-[var(--color-surface-container-lowest)] px-5 pt-[29px] pb-6 shadow-[var(--shadow-card)];
		border-color: var(--color-outline-variant);
	}

	.stat-card__header {
		@apply flex items-start justify-between gap-4;
	}

	.stat-card h3 {
		@apply mt-px mb-0 text-base leading-[1.3] font-bold text-[#4d5c73];
	}

	.stat-card p {
		@apply mt-[27px] mb-0 text-[44px] leading-none font-bold text-black;
	}

	.stat-icon {
		@apply grid h-[52px] w-[52px] flex-[0_0_52px] place-items-center rounded-full;
	}

	.stat-icon--blue {
		@apply bg-[var(--color-primary-fixed)] text-[var(--color-primary)];
	}

	.stat-icon--amber {
		@apply bg-[var(--color-tertiary-fixed)] text-[var(--color-tertiary-container)];
	}

	.stat-icon--teal {
		@apply bg-[var(--color-secondary-fixed-dim)] text-[var(--color-secondary)];
	}

	@media (max-width: 1536px) {
		.dashboard-grid {
			@apply grid-cols-1;
		}

		.insight-panel {
			@apply static max-w-[760px];
		}

		.stat-grid {
			@apply grid-cols-2;
		}
	}

	@media (min-width: 1200px) and (max-width: 1536px) {
		.stat-grid {
			@apply grid-cols-4;
		}
	}

	@media (max-width: 720px) {
		.dashboard {
			@apply gap-9;
		}

		.welcome-card,
		.quick-actions {
			@apply flex-col items-stretch;
		}

		.welcome-card {
			@apply p-6;
		}

		.quick-action {
			@apply w-full;
		}

		.stat-grid {
			@apply grid-cols-1;
		}
	}
</style>
