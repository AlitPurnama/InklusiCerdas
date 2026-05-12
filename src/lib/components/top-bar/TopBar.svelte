<script lang="ts">
	import { page } from '$app/state';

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
		<div class="user-summary">
			<span>Masuk sebagai</span>
			<strong>{userName}</strong>
		</div>
		<div class="avatar" aria-label={`Profil ${userName}`}>
			{#if avatarUrl}
				<img src={avatarUrl} alt="" />
			{:else}
				<span>{initials}</span>
			{/if}
		</div>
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
		@apply flex items-center gap-3;
	}

	.avatar {
		@apply grid place-items-center text-[var(--color-primary)];
	}

	.avatar {
		@apply h-[30px] w-[30px] overflow-hidden rounded-full bg-[var(--color-primary-container)] text-[11px] font-bold text-[var(--color-on-primary)];
		border: 1px solid color-mix(in srgb, var(--color-primary) 35%, transparent);
	}

	.user-summary {
		@apply flex flex-col items-end text-right;
	}

	.user-summary span {
		@apply text-[11px] leading-[1.2] text-[var(--color-on-surface-variant)];
	}

	.user-summary strong {
		@apply max-w-[220px] truncate text-sm leading-[1.25] font-bold text-[var(--color-primary)];
	}

	.avatar img {
		@apply h-full w-full object-cover;
	}

	@media (max-width: 900px) {
		.topbar {
			@apply px-5;
		}

		.user-summary {
			@apply hidden;
		}
	}
</style>
