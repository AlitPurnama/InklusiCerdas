# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
pnpm dlx sv@0.15.2 create --template minimal --types ts --add prettier eslint tailwindcss="plugins:typography,forms" better-auth="demo:password" mdsvex mcp="ide:other+setup:local" drizzle="database:mysql+mysql:mysql2+docker:no" --install pnpm InklusiCerdas
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

### Demo user lokal

Login memakai Better Auth email/password. Jika belum ada UI register, buat user demo dari server helper khusus development:

1. Isi env lokal:

```sh
ENABLE_DEMO_USER_SEED="true"
DEMO_USER_EMAIL="demo@example.test"
DEMO_USER_PASSWORD="ganti-password-lokal"
DEMO_USER_NAME="Pengguna Demo"
```

2. Jalankan dev server.
3. Panggil helper server:

```sh
curl -X POST http://127.0.0.1:5173/api/dev/demo-user
```

Helper hanya aktif saat development dan `ENABLE_DEMO_USER_SEED="true"`. Password diproses oleh Better Auth, bukan disimpan plaintext oleh aplikasi.

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.
