# TradeStack Backend (Supabase proxy)

This lightweight Express backend acts as a secure proxy and API layer for the TradeStack frontend and integrates with Supabase using the `service_role` key.

Features
- Verifies Supabase JWTs
- Creates and lists stores, products, orders, invitations
- Uses Supabase Admin (service role) key to perform server-side actions

Quick start

1. Copy `.env.example` to `.env` and fill `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` (service_role key)

2. Install dependencies

```powershell
cd server
npm install
```

3. Run server

```powershell
npm run dev
```

4. The server listens on `http://localhost:4000` by default. API base: `http://localhost:4000/api`

Notes
- Do NOT expose the `SUPABASE_SERVICE_KEY` in client-side code. Use this backend to perform privileged operations.
- The backend uses `supabase.auth.getUser(token)` to verify incoming Bearer tokens and attach `req.user`.
- The `supabase/schema.sql` file contains recommended table definitions for your Supabase project. Run it in your Supabase SQL editor.
