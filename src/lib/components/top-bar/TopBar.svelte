<script lang="ts">
	import { page } from '$app/state';
	import { Bell, Settings } from 'lucide-svelte';

	type AuthUser = {
		name?: string;
		email?: string;
		image?: string;
	} | null;

	const authUser = $derived((page.data.authUser ?? null) as AuthUser);
	const userName = $derived(authUser?.name || authUser?.email || 'Pengguna');
	const avatarUrl = $derived(authUser?.image || '');

	const initials = $derived(
		userName
			.split(' ')
			.map((word: string) => word[0])
			.join('')
			.slice(0, 2)
			.toUpperCase()
	);
</script>

<header class="topbar">
	<div class="topbar__spacer"></div>
	<div class="topbar__actions" aria-label="Aksi akun">
		<button class="icon-button" type="button" aria-label="Notifikasi">
			<Bell size={18} strokeWidth={1.9} />
		</button>
		<button class="icon-button" type="button" aria-label="Pengaturan">
			<Settings size={18} strokeWidth={1.9} />
		</button>
		<button class="avatar" type="button" aria-label={`Profil ${userName}`}>
			{#if avatarUrl}
				<img src={avatarUrl} alt="" />
			{:else}
				<span>{initials}</span>
			{/if}
		</button>
	</div>
</header>

<style lang="postcss">
	@reference "tailwindcss";

	.topbar {
		@apply sticky top-0 z-10 flex min-h-[47px] items-center justify-between border-b bg-[var(--color-surface-container-lowest)] px-[31px];
		border-color: var(--color-card-border);
	}

	.topbar__spacer {
		@apply min-w-px;
	}

	.topbar__actions {
		@apply flex items-center gap-[17px];
	}

	.icon-button,
	.avatar {
		@apply grid cursor-pointer place-items-center border-0 bg-transparent text-[var(--color-primary)];
	}

	.icon-button {
		@apply h-5 w-5 p-0;
	}

	.avatar {
		@apply h-[30px] w-[30px] overflow-hidden rounded-full bg-[var(--color-primary-container)] text-[11px] font-bold text-[var(--color-on-primary)];
		border: 1px solid color-mix(in srgb, var(--color-primary) 35%, transparent);
	}

	.avatar img {
		@apply h-full w-full object-cover;
	}

	.icon-button:hover,
	.avatar:hover {
		color: var(--color-secondary);
	}

	@media (max-width: 900px) {
		.topbar {
			@apply px-5;
		}
	}
</style>
