# 🚀 TradeStack Setup Guide

## Quick Start

### 1. Configure Supabase

You need to set up a Supabase project to run this application:

1. Go to [https://supabase.com](https://supabase.com) and create a free account
2. Create a new project
3. Wait for the project to finish setting up (2-3 minutes)

### 2. Get Your Supabase Credentials

Once your project is ready:

1. Go to **Project Settings** → **API**
2. You'll need these values:
   - **Project URL** (looks like: `https://xxxxx.supabase.co`)
   - **anon/public key** (for frontend)
   - **service_role key** (for backend - keep this secret!)

### 3. Configure Frontend

Edit `project1/.env`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key-here
```

### 4. Configure Backend

Edit `project1/server/.env`:

```env
PORT=4000
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key-here
BACKEND_ORIGIN=http://localhost:4000
```

### 5. Set Up Database Schema

1. Open your Supabase project dashboard
2. Go to **SQL Editor**
3. Copy the contents of `project1/supabase/schema.sql`
4. Paste and run it in the SQL editor

### 6. Install Dependencies & Start

```powershell
# Install frontend dependencies (if not done)
cd project1
npm install

# Install backend dependencies (if not done)
cd server
npm install
cd ..

# Start backend (in one terminal)
cd server
npm run dev

# Start frontend (in another terminal)
cd ..
npm run dev
```

### 7. Access the Application

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:4000/api

## Troubleshooting

### "SUPABASE_URL or SUPABASE_SERVICE_KEY not set"

Make sure you've created the `.env` files in both:
- `project1/.env` (frontend)
- `project1/server/.env` (backend)

### "supabaseUrl is required"

Your `.env` file has placeholder values. Replace them with actual Supabase credentials.

### Database Errors

Run the SQL schema from `project1/supabase/schema.sql` in your Supabase SQL editor.

## Need Help?

Check the README files in:
- `project1/README.md`
- `project1/server/README.md`
