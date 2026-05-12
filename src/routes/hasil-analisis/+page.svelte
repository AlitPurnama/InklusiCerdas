<script lang="ts">
	import AnalysisPage from '$lib/components/analysis/AnalysisPage.svelte';
	import type { ComponentProps } from 'svelte';

	type AnalysisPageData = ComponentProps<typeof AnalysisPage>['data'];

	let { data } = $props<{ data: AnalysisPageData }>();
</script>

<AnalysisPage {data} />
