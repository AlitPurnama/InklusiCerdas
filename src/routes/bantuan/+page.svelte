<script lang="ts">
	import { resolve } from '$app/paths';
	import AppShell from '$lib/components/app-shell/AppShell.svelte';
	import { BarChart3, ClipboardList, PlusCircle } from 'lucide-svelte';

	const flow = [
		'Mulai screening baru',
		'Isi identitas dan checklist observasi',
		'Simpan draft jika belum selesai',
		'Submit menjadi siap dianalisis',
		'Jalankan Analisis AI',
		'Tinjau hasil dan rekomendasi',
		'Cetak ringkasan jika diperlukan'
	];

	const statuses = [
		{
			name: 'Draft',
			description: 'screening belum selesai dan masih bisa diedit'
		},
		{
			name: 'Siap Dianalisis',
			description: 'data sudah tersimpan dan bisa diproses AI'
		},
		{
			name: 'Sudah Dianalisis',
			description: 'hasil screening awal dan rekomendasi tersedia'
		}
	];

	const notes = [
		'Hasil bukan diagnosis medis/psikologis',
		'Hasil hanya bahan screening awal dan diskusi',
		'Jika Analisis AI sedang dinonaktifkan, data screening dapat diekspor sebagai JSON untuk ditinjau oleh tim.',
		'Keputusan lanjutan perlu dikonfirmasi guru pendamping, psikolog, dokter, atau tenaga ahli'
	];

	const faqs = [
		{
			question: 'Apakah hasil ini diagnosis?',
			answer: 'Bukan. Hasil hanya membantu screening awal dan perlu dikonfirmasi tenaga ahli.'
		},
		{
			question: 'Apakah draft bisa dilanjutkan?',
			answer: 'Bisa. Draft tersimpan dapat dibuka kembali dari daftar screening.'
		},
		{
			question: 'Mengapa ada rekomendasi guru/orang tua?',
			answer:
				'Rekomendasi membantu tindak lanjut di sekolah dan rumah agar observasi awal lebih mudah dipakai.'
		}
	];
</script>

<svelte:head>
	<title>Bantuan - InklusiCerdas</title>
</svelte:head>

<AppShell active="Bantuan">
	<section class="help-page" aria-labelledby="help-title">
		<header class="page-header">
			<div>
				<h1 id="help-title">Bantuan InklusiCerdas</h1>
				<p>Panduan singkat penggunaan sistem screening awal untuk mendukung proses PMB SLB.</p>
			</div>
		</header>

		<div class="quick-actions" aria-label="Tombol cepat">
			<a href={resolve('/screening/baru')}>
				<PlusCircle size={20} strokeWidth={2} />
				<span>Mulai Screening Baru</span>
			</a>
			<a href={resolve('/screening')}>
				<ClipboardList size={20} strokeWidth={2} />
				<span>Buka Daftar Screening</span>
			</a>
			<a href={resolve('/hasil-analisis')}>
				<BarChart3 size={20} strokeWidth={2} />
				<span>Buka Hasil Analisis</span>
			</a>
		</div>

		<div class="help-grid">
			<section class="help-section" aria-labelledby="flow-title">
				<h2 id="flow-title">Alur penggunaan</h2>
				<ol>
					{#each flow as item (item)}
						<li>{item}</li>
					{/each}
				</ol>
			</section>

			<section class="help-section" aria-labelledby="status-title">
				<h2 id="status-title">Penjelasan status</h2>
				<div class="status-list">
					{#each statuses as status (status.name)}
						<div>
							<strong>{status.name}</strong>
							<p>{status.description}</p>
						</div>
					{/each}
				</div>
			</section>

			<section class="help-section" aria-labelledby="notes-title">
				<h2 id="notes-title">Catatan penting</h2>
				<ul>
					{#each notes as note (note)}
						<li>{note}</li>
					{/each}
				</ul>
			</section>

			<section class="help-section" aria-labelledby="faq-title">
				<h2 id="faq-title">FAQ singkat</h2>
				<div class="faq-list">
					{#each faqs as faq (faq.question)}
						<article>
							<h3>{faq.question}</h3>
							<p>{faq.answer}</p>
						</article>
					{/each}
				</div>
			</section>
		</div>
	</section>
</AppShell>

<style lang="postcss">
	@reference "tailwindcss";

	.help-page {
		@apply flex flex-col gap-7;
	}

	.page-header {
		@apply flex items-start justify-between gap-8;
	}

	h1 {
		@apply m-0 text-[30px] leading-[1.2] font-bold tracking-normal text-[#00234c];
	}

	.page-header p {
		@apply mt-2 mb-0 max-w-[760px] text-[19px] leading-[1.45] text-[var(--color-on-surface-variant)];
	}

	.quick-actions {
		@apply flex flex-wrap gap-3;
	}

	.quick-actions a {
		@apply inline-flex min-h-12 items-center gap-2 rounded-md bg-[var(--color-primary-container)] px-4 text-sm font-semibold text-[var(--color-on-primary)] transition;
	}

	.quick-actions a:hover {
		@apply bg-[var(--color-primary)];
	}

	.help-grid {
		@apply grid grid-cols-2 gap-5;
	}

	.help-section {
		@apply rounded-lg border bg-[var(--color-surface-container-lowest)] p-6 shadow-[var(--shadow-card)];
		border-color: var(--color-outline-variant);
	}

	.help-section h2 {
		@apply mt-0 mb-4 text-[21px] leading-[1.3] font-bold text-[#00234c];
	}

	ol,
	ul {
		@apply m-0 space-y-3 pl-5 text-base leading-[1.55] text-[var(--color-on-surface)];
	}

	.status-list,
	.faq-list {
		@apply flex flex-col gap-4;
	}

	.status-list strong,
	.faq-list h3 {
		@apply m-0 text-base leading-[1.35] font-bold text-[var(--color-primary)];
	}

	.status-list p,
	.faq-list p {
		@apply mt-1 mb-0 text-base leading-[1.55] text-[var(--color-on-surface-variant)];
	}

	@media (max-width: 900px) {
		.help-grid {
			@apply grid-cols-1;
		}
	}
</style>
