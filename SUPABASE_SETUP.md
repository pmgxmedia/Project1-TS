# Supabase Setup Guide

## Step 1: Get Your Supabase Credentials

1. Go to https://app.supabase.com
2. Sign in or create a free account
3. Create a new project or select existing one
4. Go to **Settings** → **API**
5. Copy these values:
   - **Project URL** (e.g., `https://xxxxx.supabase.co`)
   - **anon public** key (for frontend)
   - **service_role** key (for backend - keep secret!)

## Step 2: Configure Backend Environment

Edit `server/.env`:

```env
PORT=4000
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
BACKEND_ORIGIN=http://localhost:4000
```

## Step 3: Configure Frontend Environment

Edit `.env` in project root:

```env
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## Step 4: Create Database Tables

1. Go to Supabase SQL Editor
2. Run the schema from `supabase/schema.sql`
3. Or run: `cd server && npm run migrate`

## Step 5: Start the Application

```powershell
# Terminal 1 - Backend
cd server
npm start

# Terminal 2 - Frontend
cd ..
npm run dev
```

## Verify Connection

- Backend: http://localhost:4000 should return `{"ok":true,"service":"TradeStack Backend"}`
- Frontend: http://localhost:5173 should show the platform
- Check browser console - no Supabase warnings

## Data Flow (Once Connected)

All new store registrations automatically:
1. Save to Supabase `stores` table via backend API
2. Return to frontend with server-generated ID
3. Update local state for immediate UI feedback
4. Persist across page refreshes
