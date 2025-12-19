# Service Delivery System Setup Guide

## Problem: Registration Fails with 500 Error

The service delivery provider registration is failing because the required database tables don't exist yet.

## Solution: Create Database Tables

### Step 1: Access Supabase Dashboard

1. Go to [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Open your project
3. Click on **SQL Editor** in the left sidebar

### Step 2: Run Migration SQL

1. Click **"New Query"**
2. Copy the entire contents of: `supabase/migrations/add_service_delivery_system.sql`
3. Paste into the SQL Editor
4. Click **"Run"** (or press Ctrl+Enter)

### Step 3: Verify Tables

After running the migration, verify the tables were created:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('service_providers', 'delivery_requests', 'delivery_status_history', 'provider_ratings');
```

You should see 4 tables listed.

### Step 4: Restart Server

```bash
cd server
npm run dev
```

## What Gets Created

The migration creates:

1. **service_providers** - Stores delivery provider accounts
2. **delivery_requests** - Tracks delivery requests from stores
3. **delivery_status_history** - Logs delivery status changes
4. **provider_ratings** - Stores ratings for providers

## Alternative: Quick Setup Script

Run this command to see the SQL you need to execute:

```bash
cd server
node setup-service-delivery.js
```

## Testing Registration

After the migration:

1. Open your app
2. Click "Delivery Service Provider"
3. Switch to "Register" tab
4. Fill in the form:
   - Name
   - Email
   - Phone
   - Password
   - Vehicle Type
5. Click "Register"

The registration should now succeed! ✅

## Troubleshooting

### Error: "relation 'service_providers' does not exist"
- The migration hasn't been run yet
- Run the SQL in Supabase Dashboard SQL Editor

### Error: "duplicate key value violates unique constraint"
- Email is already registered
- Try a different email or use login instead

### Error: "password must be at least 8 characters"
- Use a longer password (minimum 8 characters)

### Still getting 500 errors?
Check server logs:
```bash
cd server
npm run dev
```

Look for specific error messages in the console.
