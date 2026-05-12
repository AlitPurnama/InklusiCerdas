import { json } from '@sveltejs/kit';
import { generateScreeningReportPdf } from '$lib/server/screenings/pdf-report';
import { getScreeningById } from '$lib/server/screenings/repository';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params }) => {
	if (!locals.user) {
		return json(
			{ success: false, message: 'Login diperlukan untuk mengunduh laporan.' },
			{ status: 401 }
		);
	}

	const startedAt = Date.now();
	const shortId = params.id.slice(0, 8).toUpperCase();
	let hasAnalysis = false;

	try {
		const screening = await getScreeningById(params.id);

		if (!screening) {
			return json({ success: false, message: 'Screening tidak ditemukan.' }, { status: 404 });
		}

		if (!screening.analysisResult || !screening.parentSummary) {
			console.info('pdf.report.failed', {
				screeningId: params.id,
				shortId,
				durationMs: Date.now() - startedAt,
				hasAnalysis
			});

			return json(
				{
					success: false,
					message: 'Laporan PDF belum tersedia karena screening belum selesai dianalisis.'
				},
				{ status: 409 }
			);
		}

		hasAnalysis = true;
		const pdf = await generateScreeningReportPdf(screening);

		console.info('pdf.report.generated', {
			screeningId: params.id,
			shortId,
			durationMs: Date.now() - startedAt,
			hasAnalysis: true
		});

		return new Response(new Blob([new Uint8Array(pdf)], { type: 'application/pdf' }), {
			headers: {
				'Content-Type': 'application/pdf',
				'Content-Disposition': `attachment; filename="laporan-screening-${shortId}.pdf"`,
				'Cache-Control': 'private, no-store'
			}
		});
	} catch {
		console.error('pdf.report.failed', {
			screeningId: params.id,
			shortId,
			durationMs: Date.now() - startedAt,
			hasAnalysis
		});

		return json(
			{ success: false, message: 'Gagal membuat laporan PDF. Coba ulangi beberapa saat lagi.' },
			{ status: 500 }
		);
	}
};
