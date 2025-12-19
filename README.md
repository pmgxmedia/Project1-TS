# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Backend (optional)

This repo includes a simple Express backend integrated with Supabase in `server/`.

- See `server/.env.example` for required env vars.
- Run the server: `cd server && npm install && npm run dev`.
- Use the `supabase/schema.sql` file to create the recommended database schema in your Supabase project.
 - Apply recommended RLS and indexes with `supabase/policies.sql` (paste into Supabase SQL editor).

### Frontend integration

- In dev, API requests to `/api` are proxied to `http://localhost:4000` (see `vite.config.js`).
- To override, set `VITE_API_BASE` in a `.env` file at project root, e.g. `VITE_API_BASE=http://localhost:4000/api`.
- Invitation endpoints:
	- Validate: `GET /api/invitations/validate/:token` → `{ valid, reason?, invitation? }`
	- Accept: `POST /api/invitations/accept` with `{ token, store? }` (Bearer token optional for auto-create store).

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
