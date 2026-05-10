<script lang="ts">
	import AppShell from '$lib/components/app-shell/AppShell.svelte';
	import ScreeningCard from '$lib/components/screening/ScreeningCard.svelte';
	import { Search } from 'lucide-svelte';

	const screenings = [
		{
			name: 'Budi Santoso',
			screeningId: 'SCR-2023-001',
			age: '7 Tahun 2 Bulan',
			updatedAt: '12 April 2026',
			status: 'draft'
		},
		{
			name: 'Aisyah Putri',
			screeningId: 'SCR-2023-001',
			age: '7 Tahun 2 Bulan',
			updatedAt: '12 April 2026',
			status: 'selesai'
		},
		{
			name: 'Budi Santoso',
			screeningId: 'SCR-2023-001',
			age: '7 Tahun 2 Bulan',
			updatedAt: '12 April 2026',
			status: 'draft'
		}
	] satisfies Array<{
		name: string;
		screeningId: string;
		age: string;
		updatedAt: string;
		status: 'draft' | 'selesai';
	}>;

	let query = $state('');

	const filteredScreenings = $derived(
		screenings.filter((screening) =>
			`${screening.name} ${screening.screeningId}`
				.toLowerCase()
				.includes(query.trim().toLowerCase())
		)
	);
</script>

<AppShell active="Daftar Screening">
	<section class="screening-page" aria-labelledby="screening-title">
		<header class="page-header">
			<div>
				<h1 id="screening-title">Daftar Screening</h1>
				<p>Kelola dan pantau proses screening siswa dengan mudah</p>
			</div>
			<label class="search-field">
				<Search size={22} strokeWidth={2} aria-hidden="true" />
				<input
					bind:value={query}
					aria-label="Cari nama anak"
					type="search"
					placeholder="Cari nama anak..."
				/>
			</label>
		</header>

		<div class="screening-grid">
			{#each filteredScreenings as screening, index (`${screening.screeningId}-${index}`)}
				<ScreeningCard {...screening} />
			{:else}
				<div class="empty-state">
					<p>Tidak ada data screening yang cocok.</p>
				</div>
			{/each}
		</div>
	</section>
</AppShell>

<style lang="postcss">
	@reference "tailwindcss";

	.screening-page {
		@apply flex flex-col gap-[38px];
	}

	.page-header {
		@apply flex items-start justify-between gap-8;
	}

	h1 {
		@apply m-0 text-[30px] leading-[1.2] font-bold tracking-normal text-[#00234c];
	}

	.page-header p {
		@apply mt-2 mb-0 text-[20px] leading-[1.45] text-[#7c8494];
	}

	.search-field {
		@apply relative mt-[9px] flex h-[52px] w-full max-w-[416px] items-center rounded-md border bg-[var(--color-surface-container-lowest)] text-[var(--color-primary)];
		border-color: var(--color-outline-variant);
	}

	.search-field :global(svg) {
		@apply pointer-events-none absolute left-3.5 text-[var(--color-primary)];
	}

	input {
		@apply h-full w-full rounded-md border-0 bg-transparent pr-4 pl-[51px] text-base text-[var(--color-on-surface)] placeholder:text-[var(--color-outline-variant)] focus:ring-2 focus:ring-[var(--color-secondary-fixed-dim)] focus:outline-none;
	}

	.screening-grid {
		@apply grid grid-cols-3 gap-x-[100px] gap-y-8;
	}

	.empty-state {
		@apply col-span-full rounded-lg border bg-[var(--color-surface-container-lowest)] px-6 py-8 text-center shadow-[var(--shadow-card)];
		border-color: var(--color-outline-variant);
	}

	.empty-state p {
		@apply m-0 text-base leading-[1.5] text-[var(--color-on-surface-variant)];
	}

	@media (max-width: 1536px) {
		.screening-grid {
			@apply gap-x-12;
		}
	}

	@media (max-width: 1200px) {
		.screening-grid {
			@apply grid-cols-2 gap-x-8;
		}
	}

	@media (max-width: 760px) {
		.page-header {
			@apply flex-col gap-5;
		}

		.search-field {
			@apply mt-0 max-w-none;
		}

		.screening-grid {
			@apply grid-cols-1;
		}
	}
</style>
