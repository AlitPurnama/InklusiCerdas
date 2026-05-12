import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { json } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { auth } from '$lib/server/auth';
import { db } from '$lib/server/db';
import { user } from '$lib/server/db/auth.schema';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async () => {
	if (!dev || env.ENABLE_DEMO_USER_SEED !== 'true') {
		return json({ success: false, message: 'Helper demo user tidak aktif' }, { status: 404 });
	}

	const email = env.DEMO_USER_EMAIL?.trim();
	const password = env.DEMO_USER_PASSWORD ?? '';
	const name = env.DEMO_USER_NAME?.trim() || 'Pengguna Demo';

	if (!email || password.length < 8) {
		return json(
			{ success: false, message: 'Konfigurasi demo user belum lengkap' },
			{ status: 400 }
		);
	}

	const existing = await db
		.select({ id: user.id })
		.from(user)
		.where(eq(user.email, email))
		.limit(1);
	if (existing[0]) {
		return json({ success: true, created: false });
	}

	try {
		await auth.api.signUpEmail({
			body: {
				email,
				password,
				name
			}
		});

		return json({ success: true, created: true }, { status: 201 });
	} catch {
		return json({ success: false, message: 'Gagal membuat demo user' }, { status: 500 });
	}
};
