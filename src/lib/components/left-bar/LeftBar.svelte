<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { authClient } from '$lib/auth-client';
	import {
		ClipboardPlus,
		ClipboardCheck,
		ClipboardList,
		CircleHelp,
		FileText,
		LayoutDashboard,
		LogOut
	} from 'lucide-svelte';

	type NavItem = {
		label: string;
		href: string;
		icon: 'dashboard' | 'clipboard' | 'start' | 'analysis' | 'report' | 'help';
	};

	let { active = 'Dashboard' } = $props<{ active?: string }>();
	let isSigningOut = $state(false);

	const mainItems: NavItem[] = [
		{ label: 'Dashboard', href: '/', icon: 'dashboard' },
		{ label: 'Daftar Screening', href: '/screening', icon: 'clipboard' },
		{ label: 'Mulai Screening', href: '/screening/baru', icon: 'start' },
		{ label: 'Hasil Analisis', href: '/hasil-analisis', icon: 'analysis' },
		{ label: 'Laporan', href: '/laporan', icon: 'report' }
	];

	const supportItems: NavItem[] = [{ label: 'Bantuan', href: '/bantuan', icon: 'help' }];

	async function signOut() {
		if (isSigningOut) return;

		isSigningOut = true;

		try {
			await authClient.signOut();
			await invalidateAll();
			await goto(resolve('/login'));
		} finally {
			isSigningOut = false;
		}
	}
</script>

<aside class="leftbar" aria-label="Navigasi utama">
	<a class="brand" href={resolve('/')}>
		<span class="brand__title">InklusiCerdas</span>
		<span class="brand__subtitle">Sistem Screening SLB</span>
	</a>

	<nav class="navigation" aria-label="Menu utama">
		{#each mainItems as item (item.href)}
			<a class:active={item.label === active} class="nav-item" href={resolve(item.href as '/')}>
				<span class="nav-icon" aria-hidden="true">
					{#if item.icon === 'dashboard'}
						<LayoutDashboard size={22} strokeWidth={1.8} />
					{:else if item.icon === 'clipboard'}
						<ClipboardList size={22} strokeWidth={1.8} />
					{:else if item.icon === 'start'}
						<ClipboardPlus size={22} strokeWidth={1.8} />
					{:else if item.icon === 'analysis'}
						<ClipboardCheck size={22} strokeWidth={1.8} />
					{:else}
						<FileText size={22} strokeWidth={1.8} />
					{/if}
				</span>
				<span>{item.label}</span>
			</a>
		{/each}
	</nav>

	<nav class="support" aria-label="Menu bantuan">
		{#each supportItems as item (item.href)}
			<a
				class:active={item.label === active}
				class="nav-item nav-item--support"
				href={resolve(item.href as '/')}
			>
				<span class="nav-icon" aria-hidden="true">
					<CircleHelp size={22} strokeWidth={1.8} />
				</span>
				<span>{item.label}</span>
			</a>
		{/each}
		<button
			class="nav-item nav-item--support"
			type="button"
			disabled={isSigningOut}
			onclick={signOut}
		>
			<span class="nav-icon" aria-hidden="true">
				<LogOut size={22} strokeWidth={1.8} />
			</span>
			<span>{isSigningOut ? 'Keluar...' : 'Keluar'}</span>
		</button>
	</nav>
</aside>

<style lang="postcss">
	@reference "tailwindcss";

	.leftbar {
		@apply fixed top-0 bottom-0 left-0 z-20 flex w-[280px] flex-col border-r bg-[var(--color-surface-container-lowest)] text-[var(--color-primary)];
		inset: 0 auto 0 0;
		border-color: var(--color-card-border);
	}

	.brand {
		@apply flex min-h-[138px] flex-col justify-center;
		padding: 22px;
	}

	.brand__title {
		@apply text-[25px] leading-[1.1] font-bold text-[var(--color-primary-container)];
	}

	.brand__subtitle {
		@apply mt-[3px] text-xs leading-[1.4] text-[var(--color-on-surface)];
	}

	.navigation,
	.support {
		@apply flex flex-col gap-2;
	}

	.support {
		@apply mt-auto pb-[18px];
	}

	.nav-item {
		@apply relative mr-[30px] flex min-h-14 items-center gap-[13px] px-[22px] text-base leading-[1.2] font-medium text-[var(--color-primary)];
		border-radius: 0 999px 999px 0;
		transition:
			background-color 160ms ease,
			color 160ms ease;
	}

	button.nav-item {
		@apply cursor-pointer border-0 bg-transparent text-left;
		width: calc(100% - 30px);
	}

	.nav-item::before {
		position: absolute;
		inset: 0 auto 0 0;
		width: 3px;
		background: transparent;
		content: '';
	}

	.nav-item.active {
		background: color-mix(in srgb, var(--color-secondary-container) 44%, transparent);
		@apply font-semibold text-[var(--color-primary)];
	}

	.nav-item.active::before {
		background: var(--color-accent-teal);
	}

	.nav-item:hover {
		background: var(--color-surface-container-low);
	}

	.nav-item:disabled {
		@apply cursor-not-allowed opacity-70;
	}

	.nav-item.active:hover {
		background: color-mix(in srgb, var(--color-secondary-container) 52%, transparent);
	}

	.nav-icon {
		@apply grid h-[22px] w-[22px] flex-[0_0_22px] place-items-center text-[var(--color-primary)];
	}

	.nav-item--support {
		@apply min-h-[54px];
	}

	@media (max-width: 900px) {
		.leftbar {
			@apply sticky top-0 w-full border-r-0 border-b;
			border-color: var(--color-card-border);
		}

		.brand {
			@apply min-h-0 px-[22px] pt-[18px] pb-3;
		}

		.navigation,
		.support {
			@apply flex-row overflow-x-auto px-3 pb-3;
		}

		.support {
			@apply mt-0 pt-0;
		}

		.nav-item {
			@apply mr-0 min-w-max rounded-full px-4;
		}

		button.nav-item {
			width: auto;
		}

		.nav-item::before {
			display: none;
		}
	}
</style>
