# Setup Guide: Delivery Provider Approval System

## Quick Start

### 1. Run Database Migration

The migration adds the `approval_status` column to the `service_providers` table.

**Option A: Using Supabase Dashboard**
1. Go to your Supabase project dashboard
2. Navigate to SQL Editor
3. Copy the contents of `supabase/migrations/add_provider_approval_status.sql`
4. Paste and execute

**Option B: Using Supabase CLI**
```bash
cd project1
supabase migration up
```

**Option C: Direct SQL Execution**
```bash
# If using psql or similar
psql -h <your-host> -U <your-user> -d <your-db> -f supabase/migrations/add_provider_approval_status.sql
```

### 2. Verify Migration

Run this query to verify the migration was successful:

```sql
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'service_providers' 
  AND column_name = 'approval_status';
```

Expected result:
```
column_name     | data_type         | column_default
----------------|-------------------|----------------
approval_status | character varying | 'pending'::character varying
```

### 3. Check Existing Providers

Verify that existing providers have been set to 'approved':

```sql
SELECT id, name, email, approval_status, status
FROM service_providers
ORDER BY created_at DESC;
```

All existing providers should have `approval_status = 'approved'`.

### 4. Restart Server

If your server is running, restart it to pick up the new routes:

```bash
cd server
npm start
```

### 5. Test the System

1. **Test Registration:**
   - Navigate to the delivery provider registration page
   - Fill out and submit the form
   - Verify you see: "Registration successful! Your account is pending admin approval."

2. **Test Admin Panel:**
   - Login as admin
   - Open Admin Panel
   - Navigate to "Delivery Services" tab
   - You should see:
     - A notification badge on the tab (if there are pending providers)
     - A highlighted section showing pending providers
     - Approve/Reject buttons for each provider

3. **Test Approval:**
   - Click "Approve" on a pending provider
   - Confirm the action
   - Verify the provider can now login

4. **Test Rejection:**
   - Click "Reject" on a pending provider
   - Confirm the action
   - Verify the provider cannot login

## API Endpoints

### New Admin Endpoints

```javascript
// Get all pending provider registrations
GET /api/service-delivery/admin/providers/pending

// Get all providers (with approval status)
GET /api/service-delivery/admin/providers/all

// Approve a provider
POST /api/service-delivery/admin/providers/:providerId/approve

// Reject a provider
POST /api/service-delivery/admin/providers/:providerId/reject
Body: { "reason": "Optional rejection reason" }
```

### Example API Usage

```javascript
// Fetch pending providers
const response = await fetch('/api/service-delivery/admin/providers/pending');
const data = await response.json();
console.log(data.providers);

// Approve a provider
await fetch('/api/service-delivery/admin/providers/123/approve', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' }
});

// Reject a provider
await fetch('/api/service-delivery/admin/providers/123/reject', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ reason: 'Incomplete information' })
});
```

## Troubleshooting

### Migration Issues

**Problem:** Column already exists
```
ERROR: column "approval_status" of relation "service_providers" already exists
```

**Solution:** The migration uses `ADD COLUMN IF NOT EXISTS`, so this shouldn't happen. If it does, the column was already added. Skip this error.

**Problem:** Table doesn't exist
```
ERROR: relation "service_providers" does not exist
```

**Solution:** Run the main service delivery migration first:
```bash
# Execute the main migration
node server/setup-service-delivery.js
```

### API Issues

**Problem:** 404 on admin endpoints

**Solution:** Make sure:
1. Server is restarted after code changes
2. Routes are properly registered in `server/index.js`
3. Check server logs for errors

**Problem:** CORS errors

**Solution:** Ensure CORS is configured in `server/index.js`:
```javascript
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));
```

### Frontend Issues

**Problem:** Notification badge not showing

**Solution:** 
1. Check browser console for errors
2. Verify API call is successful: Open DevTools > Network tab
3. Check that `pendingProviders` state is being populated

**Problem:** Approve/Reject buttons not working

**Solution:**
1. Check browser console for errors
2. Verify API endpoints are accessible
3. Check server logs for backend errors

## Rollback

If you need to rollback the changes:

```sql
-- Remove the approval_status column
ALTER TABLE service_providers DROP COLUMN IF EXISTS approval_status;

-- Remove the index
DROP INDEX IF EXISTS idx_service_providers_approval_status;
```

**Note:** This will remove the approval system. Make sure to also:
1. Remove the admin endpoints from `server/routes/serviceDelivery.js`
2. Remove the pending providers section from `src/components/AdminPanel.jsx`
3. Revert the registration form changes

## Support

For issues or questions:
1. Check the main documentation: `DELIVERY_PROVIDER_APPROVAL_SYSTEM.md`
2. Review server logs: `cd server && npm start` (check console output)
3. Check browser console for frontend errors
4. Verify database migration was successful

## Next Steps

After successful setup:

1. **Configure Email Notifications** (optional)
   - Set up email service (SendGrid, AWS SES, etc.)
   - Add email sending on approval/rejection
   - Notify providers of their status

2. **Add Admin Authentication** (recommended)
   - Protect admin endpoints with authentication middleware
   - Verify admin role before allowing approval actions
   - Add audit logging

3. **Customize Approval Workflow**
   - Add custom rejection reasons
   - Implement bulk approval/rejection
   - Add approval notes/comments
   - Configure auto-expiry for old pending registrations

4. **Monitor and Test**
   - Test the complete registration flow
   - Monitor for any errors or issues
   - Gather feedback from users
   - Adjust UI/UX as needed
