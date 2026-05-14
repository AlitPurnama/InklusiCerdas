# Setup Guide Draft - InklusiCerdas

## Ringkasan

InklusiCerdas adalah platform screening awal kebutuhan khusus untuk mendukung proses PMB SLB. Sistem membantu guru/operator sekolah mengisi checklist observasi, menyimpan draft, submit screening, menjalankan analisis AI, membaca area perhatian, mendapatkan rekomendasi awal, dan menghasilkan laporan PDF.

InklusiCerdas bukan sistem PMB penuh dan bukan alat diagnosis medis/psikologis. Hasil sistem hanya dukungan screening awal. Keputusan akhir tetap perlu ditinjau guru pendamping, psikolog, dokter, atau tenaga ahli terkait.

## Stack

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

## Alur Penggunaan

1. User membuka `/login`.
2. User login memakai email dan password Better Auth.
3. Setelah login, user masuk ke dashboard `/`.
4. User membuka `/screening/baru` untuk membuat screening baru.
5. User mengisi identitas siswa dan checklist observasi.
6. User menyimpan sebagai draft atau submit screening.
7. Draft tetap bisa dilanjutkan lewat `/screening/[id]/edit`.
8. Screening yang disubmit berubah menjadi status siap dianalisis.
9. User membuka `/hasil-analisis` dan menjalankan Analisis AI.
10. Sistem menyimpan hasil analisis dan ringkasan orang tua ke database.
11. User meninjau hasil dan mengunduh laporan PDF.
12. User logout dari sidebar.

## Status Screening

Status database:

- `DRAFT`: screening belum selesai dan masih bisa diedit.
- `READY`: screening sudah disubmit dan siap dianalisis AI.
- `ANALYZED`: screening sudah dianalisis dan hasil tersedia.

Label user-facing:

- Draft
- Siap Dianalisis
- Sudah Dianalisis

## Arsitektur Teknis

### Frontend

Frontend dibangun dengan SvelteKit dan Svelte 5 runes. Tailwind CSS v4 dipasang lewat Vite plugin.

Route utama:

- `/login`: halaman login.
- `/`: dashboard utama.
- `/screening`: daftar screening.
- `/screening/baru`: form screening baru.
- `/screening/[id]/edit`: lanjutkan draft.
- `/hasil-analisis`: halaman hasil dan aksi analisis AI.
- `/analisis`: redirect ke `/hasil-analisis`.
- `/laporan`: ringkasan laporan database.
- `/bantuan`: panduan penggunaan.

Komponen shell utama berada di:

- `src/lib/components/app-shell`
- `src/lib/components/left-bar`
- `src/lib/components/top-bar`

### Auth

Auth memakai Better Auth dengan email/password.

File penting:

- `src/lib/server/auth.ts`
- `src/lib/auth-client.ts`
- `src/hooks.server.ts`
- `src/routes/api/auth/[...all]/+server.ts`

`src/hooks.server.ts` membaca session dari Better Auth dan melindungi route internal. User tanpa session diarahkan ke `/login`. Request API protected mengembalikan `401`.

Protected path:

- `/`
- `/screening`
- `/hasil-analisis`
- `/analisis`
- `/laporan`
- `/bantuan`
- `/api/screenings`

### Database

Database memakai MySQL dengan Drizzle ORM.

File penting:

- `src/lib/server/db/index.ts`
- `src/lib/server/db/schema.ts`
- `src/lib/server/db/auth.schema.ts`
- `drizzle.config.ts`
- `drizzle/0000_normal_sage.sql`

Tabel utama sistem:

- `screening`

Tabel auth Better Auth:

- `user`
- `session`
- `account`
- `verification`

Tabel tambahan/scaffold yang masih ada di schema:

- `task`

Tabel `screening` menyimpan:

- status screening
- identitas siswa
- raw payload checklist
- summary checklist
- hasil analisis AI
- ringkasan orang tua

### Screening

Instrumen dan tipe screening berada di:

- `src/lib/screening/instruments.ts`
- `src/lib/screening/types.ts`

Kategori checklist utama:

- Hambatan Penglihatan
- Hambatan Pendengaran
- Hambatan Berpikir
- Hambatan Fisik
- Komunikasi Sosial dan Perilaku
- Motorik Kasar
- Motorik Halus

### API Screening

Endpoint utama:

- `GET /api/screenings`
- `POST /api/screenings`
- `GET /api/screenings/[id]`
- `PUT /api/screenings/[id]`
- `DELETE /api/screenings/[id]`
- `PUT /api/screenings/[id]/draft`
- `POST /api/screenings/[id]/analyze`
- `GET /api/screenings/[id]/report.pdf`

Draft hanya bisa diedit/dihapus saat status masih `DRAFT`.

Analisis AI hanya bisa dijalankan saat status `READY` atau `ANALYZED`.

### AI Pipeline

AI provider dipilih dari `AI_PROVIDER`.

Default provider adalah `gemini`. Provider alternatif `kimi` juga tersedia.

File penting:

- `src/lib/server/ai/kimi.ts`
- `src/lib/server/ai/providers/gemini.ts`
- `src/lib/server/ai/providers/kimi.ts`
- `src/lib/server/ai/build-screening-ai-input.ts`
- `src/lib/server/ai/shared.ts`
- `src/lib/server/ai/agents/screening-interpreter.ts`
- `src/lib/server/ai/agents/knowledge-recommender.ts`
- `src/lib/server/ai/agents/report-writer.ts`

Pipeline Gemini:

1. Screening payload dikompakkan menjadi AI input.
2. Interpreter agent menentukan area utama, area pendukung, indikator menonjol, dan confidence hint.
3. Knowledge recommender memilih rekomendasi dari knowledge base lokal.
4. Report writer agent membuat JSON hasil analisis dan ringkasan orang tua.
5. Output divalidasi agar sesuai struktur dan disclaimer non-diagnosis.
6. Hasil disimpan ke database.

### Knowledge Base

Knowledge base lokal berada di:

- `src/lib/server/ai/knowledge/raw-knowledge.json`
- `src/lib/server/ai/knowledge/raw-knowledge.ts`
- `src/lib/server/ai/knowledge/screening-reference.ts`
- `src/lib/server/ai/knowledge/build-screening-context.ts`

Knowledge base dipakai untuk menyusun rekomendasi guru, saran rumah, follow-up, dan aturan non-diagnosis.

### PDF Report

PDF dibuat server-side dengan PDFKit.

File penting:

- `src/lib/server/screenings/pdf-report.ts`
- `src/routes/api/screenings/[id]/report.pdf/+server.ts`

PDF hanya bisa dibuat jika screening sudah memiliki `analysisResult` dan `parentSummary`.

PDF berisi:

- header laporan
- identitas screening
- ringkasan hasil
- area perhatian utama
- ringkasan checklist
- rekomendasi awal untuk guru
- ringkasan untuk orang tua
- tindak lanjut
- catatan dan tanda tangan manual

## Environment Variables

Buat `.env` berdasarkan `.env.example`.

```env
DATABASE_URL="mysql://user:password@host:port/db-name"
ORIGIN=""
BETTER_AUTH_SECRET=""

ENABLE_DEMO_USER_SEED="false"
DEMO_USER_EMAIL=""
DEMO_USER_PASSWORD=""
DEMO_USER_NAME="Pengguna Lokal"

AI_PROVIDER="gemini"
GEMINI_API_KEY=""
GEMINI_MODEL="gemini-2.5-flash"
KIMI_API_KEY=""
```

Keterangan:

- `DATABASE_URL`: koneksi MySQL untuk Drizzle dan Better Auth.
- `ORIGIN`: base URL aplikasi untuk Better Auth.
- `BETTER_AUTH_SECRET`: secret Better Auth. Production wajib high entropy dan minimal 32 karakter.
- `ENABLE_DEMO_USER_SEED`: mengaktifkan helper seed demo user khusus development.
- `DEMO_USER_EMAIL`: email demo user untuk helper development.
- `DEMO_USER_PASSWORD`: password demo user untuk helper development.
- `DEMO_USER_NAME`: nama demo user untuk helper development.
- `AI_PROVIDER`: provider AI, default `gemini`, alternatif `kimi`.
- `GEMINI_API_KEY`: API key Gemini, hanya server-side.
- `GEMINI_MODEL`: model Gemini.
- `KIMI_API_KEY`: API key Kimi jika memakai provider Kimi.

Jangan commit `.env` dan jangan menulis secret asli di dokumentasi.

## Development Setup

### 1. Install Dependency

```bash
pnpm install
```

### 2. Siapkan Environment

Buat file `.env` dari `.env.example`, lalu isi konfigurasi lokal.

Contoh lokal:

```env
DATABASE_URL="mysql://user:password@localhost:3306/inklusicerdas"
ORIGIN="http://localhost:5173"
BETTER_AUTH_SECRET="<secret-lokal-32-karakter-atau-lebih>"

ENABLE_DEMO_USER_SEED="false"

AI_PROVIDER="gemini"
GEMINI_API_KEY="<gemini-api-key>"
GEMINI_MODEL="gemini-2.5-flash"
```

### 3. Siapkan Database MySQL

Buat database MySQL kosong sesuai `DATABASE_URL`.

### 4. Apply Schema Database

Script database tersedia di `package.json`.

Untuk development cepat:

```bash
pnpm run db:push
```

Untuk workflow migration:

```bash
pnpm run db:migrate
```

Jalankan hanya setelah `DATABASE_URL` benar dan database siap.

### 5. Jalankan Dev Server

```bash
pnpm run dev
```

Buka:

```text
http://localhost:5173
```

### 6. Login User

Aplikasi memakai Better Auth email/password. User harus tersedia di tabel auth.

Untuk development, tersedia helper demo user:

```text
POST /api/dev/demo-user
```

Syarat:

- app berjalan dalam mode development
- `ENABLE_DEMO_USER_SEED=true`
- `DEMO_USER_EMAIL` terisi
- `DEMO_USER_PASSWORD` minimal 8 karakter

Jangan aktifkan helper demo user di production.

## Production Setup

### 1. Build Aplikasi

```bash
pnpm run build
```

Preview build lokal:

```bash
pnpm run preview
```

### 2. Adapter Deploy

Project saat ini memakai `@sveltejs/adapter-auto`.

Jika platform deploy sudah jelas dan tidak didukung adapter-auto, ganti adapter sesuai target. Untuk Node server/VPS biasanya perlu adapter khusus seperti adapter-node. Konfigurasi target deploy belum spesifik di project saat ini.

### 3. Environment Production

Set env production di platform deploy:

- `DATABASE_URL`
- `ORIGIN`
- `BETTER_AUTH_SECRET`
- `AI_PROVIDER`
- `GEMINI_API_KEY` atau `KIMI_API_KEY`
- `GEMINI_MODEL` jika memakai Gemini

Pastikan:

- `BETTER_AUTH_SECRET` high entropy dan stabil.
- `ORIGIN` sama dengan domain production.
- API key AI hanya server-side.
- `.env` tidak masuk repository.
- `ENABLE_DEMO_USER_SEED=false`.

### 4. Database Production

Gunakan MySQL production dengan backup dan akses terbatas.

Migration script tersedia:

```bash
pnpm run db:migrate
```

Jalankan migration dengan prosedur rilis production, backup, dan rollback plan.

### 5. Security Production

- Pakai HTTPS.
- Batasi akses database.
- Rotasi secret jika bocor.
- Jangan aktifkan demo seed.
- Jangan log data pribadi siswa.
- Pastikan PDF tidak menyertakan data sensitif berlebihan.
- Pastikan route internal tetap protected.

## Useful Commands

```bash
pnpm run dev
```

Menjalankan dev server.

```bash
pnpm run build
```

Build production.

```bash
pnpm run preview
```

Preview hasil build.

```bash
pnpm run check
```

Menjalankan `svelte-check`.

```bash
pnpm run check:watch
```

Menjalankan `svelte-check` watch mode.

```bash
pnpm run lint
```

Menjalankan Prettier check dan ESLint.

```bash
pnpm run format
```

Format project dengan Prettier.

```bash
pnpm run db:push
```

Push schema Drizzle ke database.

```bash
pnpm run db:generate
```

Generate migration Drizzle.

```bash
pnpm run db:migrate
```

Jalankan migration Drizzle.

```bash
pnpm run db:studio
```

Buka Drizzle Studio.

```bash
pnpm run auth:schema
```

Generate schema Better Auth ke `src/lib/server/db/auth.schema.ts`.

## Project Structure

```text
drizzle/
  Migration SQL dan metadata Drizzle.

src/hooks.server.ts
  Session Better Auth dan proteksi route internal.

src/routes/
  Route SvelteKit untuk halaman dan API.

src/routes/api/auth/[...all]/
  Handler Better Auth.

src/routes/api/dev/demo-user/
  Helper seed demo user khusus development.

src/routes/api/screenings/
  API screening, draft, analisis AI, dan PDF.

src/lib/auth-client.ts
  Client Better Auth untuk login/logout.

src/lib/components/
  Komponen UI app shell, sidebar, topbar, analysis, screening card.

src/lib/screening/
  Instrumen checklist dan type screening.

src/lib/server/auth.ts
  Konfigurasi Better Auth server.

src/lib/server/db/
  Drizzle connection dan schema database.

src/lib/server/screenings/
  Repository screening, dashboard summary, analysis loader, PDF report.

src/lib/server/ai/
  AI provider selector, provider Gemini/Kimi, agents, prompt, validator.

src/lib/server/ai/knowledge/
  Knowledge base lokal dan mapping rekomendasi.
```

## Security & Privacy Notes

- Hasil InklusiCerdas bukan diagnosis medis atau psikologis.
- Hasil hanya dukungan screening awal dan bahan diskusi.
- Keputusan akhir perlu ditinjau guru pendamping, psikolog, dokter, atau tenaga ahli.
- Data pribadi siswa harus dijaga dan tidak boleh muncul di log.
- API key Gemini/Kimi hanya boleh dipakai server-side.
- `.env` tidak boleh di-commit.
- Demo user seed hanya untuk development dan harus nonaktif di production.
- Route internal dilindungi oleh `src/hooks.server.ts`.
- Endpoint `/api/screenings` butuh login.
- PDF sebaiknya tetap memakai label aman dan tidak menampilkan data sensitif berlebihan.
- Log error sebaiknya memakai metadata aman, bukan payload identitas siswa penuh.
