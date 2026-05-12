import type { Handle } from '@sveltejs/kit';
import { auth } from '$lib/server/auth';

const handleBetterAuth: Handle = async ({ event, resolve }) => {
	const session = await auth.api.getSession({ headers: event.request.headers });

	if (session) {
		event.locals.session = session.session;
		event.locals.user = session.user;
	}

	const { pathname } = event.url;
	if (event.locals.user && pathname === '/login') {
		return redirectResponse('/');
	}

	if (!event.locals.user && isProtectedPath(pathname)) {
		if (pathname.startsWith('/api/')) {
			return Response.json({ success: false, message: 'Login diperlukan' }, { status: 401 });
		}

		return redirectResponse('/login');
	}

	return resolve(event);
};

export const handle: Handle = handleBetterAuth;

function isProtectedPath(pathname: string) {
	return (
		pathname === '/' ||
		pathname.startsWith('/screening') ||
		pathname.startsWith('/hasil-analisis') ||
		pathname.startsWith('/analisis') ||
		pathname.startsWith('/laporan') ||
		pathname.startsWith('/bantuan') ||
		pathname.startsWith('/api/screenings')
	);
}

function redirectResponse(location: string) {
	return new Response(null, {
		status: 303,
		headers: { location }
	});
}
