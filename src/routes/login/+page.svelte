<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { authClient } from '$lib/auth-client';

	let email = $state('');
	let password = $state('');
	let isLoading = $state(false);
	let errorMessage = $state('');

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (isLoading) return;

		isLoading = true;
		errorMessage = '';

		try {
			const result = await authClient.signIn.email({
				email,
				password,
				rememberMe: true
			});

			if (result.error) {
				errorMessage = 'Email atau password tidak sesuai.';
				return;
			}

			await invalidateAll();
			await goto(resolve('/'));
		} catch {
			errorMessage = 'Email atau password tidak sesuai.';
		} finally {
			isLoading = false;
		}
	}
</script>

<svelte:head>
	<title>Masuk - InklusiCerdas</title>
</svelte:head>

<main class="login-page">
	<section class="login-panel" aria-labelledby="login-title">
		<div class="brand-block">
			<p>InklusiCerdas</p>
			<h1 id="login-title">Sistem Screening Awal SLB</h1>
		</div>

		<form class="login-form" onsubmit={handleSubmit}>
			<label>
				<span>Email</span>
				<input
					bind:value={email}
					type="email"
					name="email"
					autocomplete="email"
					required
					disabled={isLoading}
				/>
			</label>

			<label>
				<span>Password</span>
				<input
					bind:value={password}
					type="password"
					name="password"
					autocomplete="current-password"
					required
					disabled={isLoading}
				/>
			</label>

			{#if errorMessage}
				<p class="error-message" role="alert">{errorMessage}</p>
			{/if}

			<button type="submit" disabled={isLoading}>
				{isLoading ? 'Memproses...' : 'Masuk'}
			</button>
		</form>
	</section>
</main>

<style lang="postcss">
	@reference "tailwindcss";

	.login-page {
		@apply grid min-h-screen place-items-center bg-[var(--color-surface-container)] px-5 py-10;
	}

	.login-panel {
		@apply w-full max-w-[420px] rounded-lg border bg-[var(--color-surface-container-lowest)] p-8 shadow-[var(--shadow-card)];
		border-color: var(--color-outline-variant);
	}

	.brand-block {
		@apply mb-8;
	}

	.brand-block p {
		@apply m-0 text-[30px] leading-[1.15] font-bold text-[var(--color-primary)];
	}

	.brand-block h1 {
		@apply mt-2 mb-0 text-base leading-[1.45] font-medium text-[var(--color-on-surface-variant)];
	}

	.login-form {
		@apply flex flex-col gap-5;
	}

	label {
		@apply flex flex-col gap-2 text-sm leading-[1.3] font-semibold text-[var(--color-primary)];
	}

	input {
		@apply h-12 rounded-md border bg-white px-3 text-base text-[var(--color-on-surface)] focus:ring-2 focus:ring-[var(--color-secondary-fixed-dim)] focus:outline-none disabled:cursor-not-allowed disabled:bg-[var(--color-surface-container-low)];
		border-color: var(--color-outline-variant);
	}

	.error-message {
		@apply m-0 rounded-md bg-[var(--color-error-container)] px-4 py-3 text-sm leading-[1.45] font-semibold text-[var(--color-on-error-container)];
	}

	button {
		@apply mt-1 h-12 cursor-pointer rounded-md border-0 bg-[var(--color-primary-container)] px-4 text-base font-semibold text-[var(--color-on-primary)] transition disabled:cursor-not-allowed disabled:opacity-70;
	}

	button:hover:not(:disabled) {
		@apply bg-[var(--color-primary)];
	}
</style>
