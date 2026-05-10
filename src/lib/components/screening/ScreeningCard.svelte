<script lang="ts">
	import { ArrowRight, Calendar, Cake, Eye } from 'lucide-svelte';

	type ScreeningStatus = 'draft' | 'selesai';

	let {
		name,
		screeningId,
		age,
		updatedAt,
		status,
		actionLabel = status === 'draft' ? 'Lanjutkan Screening' : 'Buka Hasil'
	} = $props<{
		name: string;
		screeningId: string;
		age: string;
		updatedAt: string;
		status: ScreeningStatus;
		actionLabel?: string;
	}>();

	const statusLabel = $derived(status === 'draft' ? 'DRAFT' : 'Selesai');
</script>

<article class="screening-card">
	<div class="card-header">
		<div>
			<h2>{name}</h2>
			<p>ID: {screeningId}</p>
		</div>
		<span class={`status-chip status-chip--${status}`}>
			<span aria-hidden="true"></span>
			{statusLabel}
		</span>
	</div>

	<div class="card-meta" aria-label="Informasi screening">
		<div class="meta-row">
			<Cake size={14} strokeWidth={1.8} aria-hidden="true" />
			<span>{age}</span>
		</div>
		<div class="meta-row">
			<Calendar size={14} strokeWidth={1.8} aria-hidden="true" />
			<span>Diperbarui {updatedAt}</span>
		</div>
	</div>

	<button class:secondary={status === 'selesai'} class="card-action" type="button">
		{#if status === 'selesai'}
			<Eye size={14} strokeWidth={2} aria-hidden="true" />
		{/if}
		<span>{actionLabel}</span>
		{#if status === 'draft'}
			<ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
		{/if}
	</button>
</article>

<style lang="postcss">
	@reference "tailwindcss";

	.screening-card {
		@apply flex min-h-[239px] flex-col rounded border bg-[var(--color-surface-container-lowest)] px-[19px] pt-6 pb-[27px] shadow-[var(--shadow-card)];
		border-color: var(--color-outline-variant);
	}

	.card-header {
		@apply flex items-start justify-between gap-4 border-b pb-[22px];
		border-color: color-mix(in srgb, var(--color-outline) 48%, transparent);
	}

	h2 {
		@apply m-0 max-w-[150px] text-[20px] leading-[1.15] font-semibold tracking-normal text-[#00234c];
	}

	.card-header p {
		@apply mt-[7px] mb-0 text-[11px] leading-[1.3] text-[var(--color-outline)];
	}

	.status-chip {
		@apply mt-[2px] inline-flex min-h-[17px] shrink-0 items-center gap-1 rounded-full px-[7px] text-[10px] leading-none font-semibold;
	}

	.status-chip span {
		@apply h-[5px] w-[5px] rounded-full;
	}

	.status-chip--draft {
		@apply bg-[var(--color-tertiary-fixed)] text-[#e99431];
	}

	.status-chip--draft span {
		@apply bg-[#f3a447];
	}

	.status-chip--selesai {
		@apply bg-[#c8f8cf] text-[#47a95d];
	}

	.status-chip--selesai span {
		@apply bg-[#5cbf70];
	}

	.card-meta {
		@apply flex flex-col gap-[9px] py-[13px];
	}

	.meta-row {
		@apply flex items-center gap-[9px] text-[11px] leading-[1.25] text-[var(--color-outline)];
	}

	.meta-row :global(svg) {
		@apply shrink-0 text-[var(--color-outline)];
	}

	.card-action {
		@apply mt-auto flex min-h-[30px] w-full items-center justify-center gap-2 rounded-md border-0 bg-[var(--color-primary)] px-3 text-[13px] leading-none font-semibold text-[var(--color-on-primary)] transition-colors;
	}

	.card-action:hover {
		@apply bg-[var(--color-primary-container)];
	}

	.card-action.secondary {
		@apply border bg-transparent text-[var(--color-primary)];
		border-color: var(--color-outline-variant);
	}

	.card-action.secondary:hover {
		@apply bg-[var(--color-surface-container-low)];
	}
</style>
