<script lang="ts">
	import LeftBar from '$lib/components/left-bar/LeftBar.svelte';
	import TopBar from '$lib/components/top-bar/TopBar.svelte';

	let { children, active = 'Dashboard' } = $props<{
		children: import('svelte').Snippet;
		active?: string;
	}>();
</script>

<div class="app-shell">
	<LeftBar {active} />
	<div class="app-shell__body">
		<TopBar />
		<main class="app-shell__main">
			{@render children()}
		</main>
	</div>
</div>

<style lang="postcss">
	@reference "tailwindcss";

	.app-shell {
		@apply min-h-screen bg-[var(--color-surface-container)];
	}

	.app-shell__body {
		@apply min-h-screen pl-[280px];
	}

	.app-shell__main {
		@apply mx-auto w-full max-w-[1680px] px-8 py-14;
	}

	@media (max-width: 900px) {
		.app-shell__body {
			@apply pl-0;
		}

		.app-shell__main {
			@apply px-5 py-7;
		}
	}
</style>
