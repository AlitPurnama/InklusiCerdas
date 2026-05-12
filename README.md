# InklusiCerdas

Platform screening awal kebutuhan khusus untuk mendukung proses PMB SLB.

InklusiCerdas membantu guru membaca checklist observasi, menemukan area perhatian, menyusun rekomendasi awal untuk guru/orang tua, dan menghasilkan laporan PDF. Hasil sistem adalah dukungan screening awal, bukan diagnosis medis atau psikologis.

## Tech Stack

- SvelteKit
- Svelte 5
- TypeScript
- Tailwind CSS
- Better Auth
- Drizzle ORM
- MySQL
- Gemini API
- PDFKit
- pnpm

## Requirements

- Node.js 24.x direkomendasikan. Project belum mendefinisikan `engines`, tetapi dependency type Node memakai `@types/node@^24`.
- pnpm
- MySQL
- Gemini API key
- Environment variable server-side

## Environment Variables

Salin `.env.example` ke `.env`, lalu isi nilai sesuai environment. Jangan commit `.env` atau secret asli.

```sh
DATABASE_URL="mysql://user:password@localhost:3306/inklusicerdas"
ORIGIN="http://localhost:5173"
BETTER_AUTH_SECRET="replace-with-secure-random-secret"

ENABLE_DEMO_USER_SEED="false"
DEMO_USER_EMAIL="user@example.test"
DEMO_USER_PASSWORD="replace-with-local-password"
DEMO_USER_NAME="Pengguna Lokal"

AI_PROVIDER="gemini"
GEMINI_API_KEY="your-gemini-api-key"
GEMINI_MODEL="gemini-2.5-flash"
KIMI_API_KEY=""
```

Catatan Better Auth:

- Aplikasi saat ini membaca `ORIGIN` sebagai base URL Better Auth di `src/lib/server/auth.ts`.
- Jika deployment biasa memakai nama `BETTER_AUTH_URL`, set nilai `ORIGIN` ke URL yang sama, misalnya `http://localhost:5173` untuk lokal atau `https://your-domain.com` untuk production.

Variable utama:

- `DATABASE_URL`: koneksi MySQL untuk Drizzle dan Better Auth.
- `ORIGIN`: base URL aplikasi untuk Better Auth.
- `BETTER_AUTH_SECRET`: secret server-side Better Auth. Gunakan string random kuat.
- `ENABLE_DEMO_USER_SEED`: aktifkan helper pembuatan akun lokal. Pakai `false` di production.
- `DEMO_USER_EMAIL`, `DEMO_USER_PASSWORD`, `DEMO_USER_NAME`: data akun lokal untuk helper development.
- `AI_PROVIDER`: provider AI. Default project memakai `gemini`.
- `GEMINI_API_KEY`: API key Gemini, hanya di server env.
- `GEMINI_MODEL`: model Gemini, default `gemini-2.5-flash`.
- `KIMI_API_KEY`: optional/fallback provider env; tidak diperlukan jika `AI_PROVIDER="gemini"`.

## Development Setup

1. Clone repository.

```sh
git clone <repo-url>
cd InklusiCerdas
```

2. Install dependency.

```sh
pnpm install
```

3. Copy environment file.

```sh
cp .env.example .env
```

4. Isi `.env` dengan `DATABASE_URL`, `ORIGIN`, `BETTER_AUTH_SECRET`, dan `GEMINI_API_KEY`.

5. Buat database MySQL lokal.

```sql
CREATE DATABASE inklusicerdas;
```

6. Jalankan migration Drizzle.

```sh
pnpm db:migrate
```

Untuk workflow schema push lokal, script ini juga tersedia:

```sh
pnpm db:push
```

7. Jalankan dev server.

```sh
pnpm dev
```

8. Buka aplikasi.

```text
http://localhost:5173
```

## Login Development

- Route login: `/login`
- Dashboard utama: `/`
- Route internal seperti `/screening`, `/screening/baru`, `/hasil-analisis`, `/laporan`, dan `/bantuan` protected oleh Better Auth.
- Logout tersedia di sidebar.

Untuk membuat akun lokal, aktifkan helper development:

```sh
ENABLE_DEMO_USER_SEED="true"
DEMO_USER_EMAIL="user@example.test"
DEMO_USER_PASSWORD="replace-with-local-password"
DEMO_USER_NAME="Pengguna Lokal"
```

Jalankan dev server, lalu panggil endpoint:

```sh
curl -X POST http://127.0.0.1:5173/api/dev/demo-user
```

Helper ini hanya aktif saat development dan `ENABLE_DEMO_USER_SEED="true"`. Jangan aktifkan di production.

## AI / Gemini Setup

- Gemini dipakai untuk menyusun hasil screening awal dan rekomendasi pendamping.
- Knowledge base lokal berada di `src/lib/server/ai/knowledge/`.
- Data screening dipadatkan dan disanitasi sebelum dikirim ke Gemini.
- Hasil analisis disimpan di database.
- Jika screening sudah dianalisis, endpoint analisis memakai hasil cache dan tidak memanggil Gemini ulang, kecuali nanti ada fitur re-analyze.
- PDF tidak diupload ke Gemini setiap request.

## PDF Report

- Tombol `Simpan ke PDF` tersedia pada halaman hasil analisis.
- Endpoint PDF: `GET /api/screenings/[id]/report.pdf`
- PDF digenerate server-side memakai PDFKit.
- PDF tidak memakai `window.print`.
- PDF hanya tersedia untuk screening yang sudah dianalisis.

## Production Setup

1. Install dependency dengan lockfile.

```sh
pnpm install --frozen-lockfile
```

2. Build aplikasi.

```sh
pnpm run build
```

3. Jalankan sesuai adapter/deploy target.

Project saat ini memakai `@sveltejs/adapter-auto`. Untuk production target tertentu, konfigurasi adapter SvelteKit mungkin perlu disesuaikan.

4. Set environment production.

```sh
DATABASE_URL="mysql://user:password@prod-host:3306/inklusicerdas"
ORIGIN="https://your-domain.com"
BETTER_AUTH_SECRET="replace-with-production-secure-random-secret"
AI_PROVIDER="gemini"
GEMINI_API_KEY="your-production-gemini-api-key"
GEMINI_MODEL="gemini-2.5-flash"
ENABLE_DEMO_USER_SEED="false"
```

Production notes:

- `ORIGIN` harus memakai domain production. Ini berfungsi sebagai base URL Better Auth.
- `BETTER_AUTH_SECRET` harus secure random string dan berbeda dari development.
- `DATABASE_URL` harus menunjuk ke MySQL production.
- `GEMINI_API_KEY` harus disimpan sebagai server env, bukan client/public env.
- `ENABLE_DEMO_USER_SEED` harus `false` atau tidak diset.

## Production Security Checklist

- [ ] `BETTER_AUTH_SECRET` kuat dan berbeda dari development.
- [ ] `ORIGIN` sesuai domain production.
- [ ] `DATABASE_URL` production benar.
- [ ] `GEMINI_API_KEY` tersedia di server env.
- [ ] `ENABLE_DEMO_USER_SEED` tidak aktif.
- [ ] `/demo` route tidak tersedia.
- [ ] Route internal protected.
- [ ] Tidak ada secret di repository.
- [ ] PDF report tidak menampilkan data sensitif berlebihan.

## Useful Commands

```sh
pnpm dev
pnpm check
pnpm run build
pnpm lint
pnpm db:migrate
pnpm db:push
pnpm db:generate
pnpm db:studio
```

Command lain dari `package.json`:

- `pnpm check:watch`: menjalankan Svelte check dalam mode watch.
- `pnpm format`: menjalankan Prettier write untuk seluruh repository.
- `pnpm auth:schema`: generate schema Better Auth ke `src/lib/server/db/auth.schema.ts`.

Opsional jika perlu menjalankan ESLint langsung:

```sh
pnpm exec eslint .
```

## Project Structure

- `src/routes`: halaman SvelteKit dan API route.
- `src/lib/components`: komponen UI aplikasi.
- `src/lib/screening`: tipe dan instrumen checklist screening.
- `src/lib/server/ai`: pipeline AI server-side.
- `src/lib/server/ai/knowledge`: knowledge base lokal untuk rekomendasi.
- `src/lib/server/screenings`: repository screening, summary dashboard/laporan, dan PDF report.
- `drizzle`: migration Drizzle.

## Notes / Limitations

- Sistem adalah dukungan screening awal, bukan diagnosis medis/psikologis.
- Hasil perlu ditinjau guru, sekolah, dan tenaga ahli terkait.
- Output AI divalidasi dan digunakan sebagai laporan pendamping, bukan keputusan final.
- Data pribadi siswa, orang tua/wali, dan hasil screening harus diperlakukan hati-hati.
