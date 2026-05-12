# InklusiCerdas

Aplikasi screening awal PMB SLB berbasis SvelteKit, Better Auth, Drizzle, MySQL, dan Gemini.

## Menjalankan Lokal

```sh
pnpm install
pnpm dev
```

Salin `.env.example` ke `.env`, lalu isi `DATABASE_URL`, `BETTER_AUTH_SECRET`, dan `GEMINI_API_KEY`.

## Akun Lokal

Login memakai Better Auth email/password. Untuk membuat satu akun lokal saat development, aktifkan helper berikut di `.env`:

```sh
ENABLE_DEMO_USER_SEED="true"
DEMO_USER_EMAIL="user@example.test"
DEMO_USER_PASSWORD="ganti-password-lokal"
DEMO_USER_NAME="Pengguna Lokal"
```

Jalankan dev server, lalu panggil:

```sh
curl -X POST http://127.0.0.1:5173/api/dev/demo-user
```

Helper hanya aktif saat development dan `ENABLE_DEMO_USER_SEED="true"`. Password diproses oleh Better Auth.

## Pemeriksaan

```sh
pnpm check
pnpm lint
pnpm build
```
