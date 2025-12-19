# Delivery Hub Backend - Quick Start Guide

## 🚀 What Was Created

### Backend Infrastructure
1. **Database Schema** (`src/services/delivery-schema.sql`)
   - 6 tables with full relationships
   - Automatic triggers for stats updates
   - Row-level security policies
   - Real-time analytics views

2. **API Routes** (`server/routes/delivery.js`)
   - 30+ RESTful endpoints
   - Server-Sent Events for live updates
   - Complete CRUD operations
   - Real-time tracking system

3. **Frontend Service** (`src/services/deliveryService.js`)
   - API client wrapper
   - SSE connection manager
   - Utility functions
   - Automatic reconnection

4. **Updated Component** (`src/components/DeliveryHub.jsx`)
   - Integrated with backend API
   - Real-time updates via SSE
   - Live analytics dashboard
   - Persistent data storage

### Supporting Files
- `DELIVERY_HUB_BACKEND.md` - Complete documentation
- `delivery-seed.sql` - Sample data for testing
- `migrate-delivery.js` - Migration helper
- `generate-test-data.js` - Quick data generator

## 📋 Setup Steps

### 1. Database Migration

**Option A - Supabase Dashboard (Easiest)**
```bash
# 1. Copy contents of src/services/delivery-schema.sql
# 2. Go to Supabase Dashboard > SQL Editor
# 3. Paste and execute
```

**Option B - Supabase CLI**
```bash
supabase db reset
supabase db push
```

**Option C - Direct SQL**
```bash
psql -U postgres -d your_database -f src/services/delivery-schema.sql
```

### 2. Generate Test Data

**Method 1 - Using Node Script**
```bash
# Get your store ID from Supabase Dashboard
node server/generate-test-data.js <your-store-id>
```

**Method 2 - Using SQL Seed File**
```bash
# 1. Edit src/services/delivery-seed.sql
# 2. Replace 'YOUR_STORE_ID' with actual store UUID
# 3. Execute via SQL Editor or psql
```

### 3. Start Backend Server

```bash
cd server
npm install  # if not already done
npm start
```

Server runs on: `http://localhost:4000`

### 4. Start Frontend

```bash
npm run dev
```

Frontend runs on: `http://localhost:5173`

## ✅ Verification

### Check Tables Created
```javascript
node server/migrate-delivery.js --verify
```

### Test API Endpoints
```bash
# Get contractors
curl http://localhost:4000/api/delivery/contractors/<store-id>

# Get jobs
curl http://localhost:4000/api/delivery/jobs/<store-id>

# Get analytics
curl http://localhost:4000/api/delivery/analytics/<store-id>/realtime
```

### Test Real-time Updates
1. Open browser console
2. Navigate to Delivery Hub
3. Look for: `📡 Connected to delivery updates`
4. Create a new job
5. Watch for: `📡 Received job_created`

## 🎯 Key Features

### Real-time Updates (SSE)
- Automatic job updates
- Live contractor status
- Location tracking
- Analytics refresh
- No polling required

### Persistent Data
- All data stored in Supabase
- Automatic backups
- Row-level security
- Audit trail via tracking events

### Live Analytics
- Real-time metrics
- Historical trends
- Contractor performance
- Revenue tracking
- Distance monitoring

## 🔧 Common Tasks

### Create a Contractor
```javascript
await deliveryService.createContractor(storeId, {
  name: 'John Doe',
  type: 'motorcycle',
  phone: '+27 82 123 4567',
  email: 'john@example.com'
})
```

### Create a Delivery Job
```javascript
await deliveryService.createJob(storeId, {
  customer_name: 'Jane Smith',
  customer_phone: '+27 81 234 5678',
  pickup_address: '123 Main St',
  delivery_address: '456 Oak Ave',
  delivery_fee: 50.00,
  priority: 'normal'
})
```

### Assign Job to Contractor
```javascript
await deliveryService.assignJob(storeId, jobId, contractorId)
```

### Update Job Status
```javascript
await deliveryService.updateJob(storeId, jobId, {
  status: 'in_transit'
})
```

### Track Live Updates
```javascript
deliveryService.connectToUpdates(storeId, (eventType, data) => {
  console.log('Update:', eventType, data)
})
```

## 📊 Database Tables

| Table | Purpose | Key Fields |
|-------|---------|------------|
| `delivery_contractors` | Contractor profiles | name, type, rating, status |
| `delivery_jobs` | Delivery jobs | job_number, status, addresses |
| `delivery_tracking_events` | Event history | job_id, event_type, location |
| `delivery_zones` | Service areas | polygon, pricing |
| `delivery_analytics_snapshots` | Daily metrics | revenue, jobs, performance |
| `delivery_contractor_ratings` | Performance reviews | rating, review, categories |

## 🎨 Job Status Flow

```
pending → assigned → accepted → pickup_started → 
picked_up → in_transit → arrived → delivered
```

Alternative paths:
- `pending → cancelled`
- Any status → `failed`

## 🔐 Security

- ✅ Row-level security enabled
- ✅ Store-based authorization
- ✅ Authenticated access only
- ✅ Input validation
- ✅ SQL injection protection

## 📱 Real-time Events

| Event | Trigger | Data |
|-------|---------|------|
| `job_created` | New job | Full job object |
| `job_updated` | Status change | Updated job |
| `job_assigned` | Contractor assigned | Job with contractor |
| `job_location_update` | GPS update | Location coords |
| `contractor_updated` | Status change | Updated contractor |
| `rating_created` | New review | Rating object |

## 🐛 Troubleshooting

### SSE Not Connecting
```javascript
// Check browser console for:
// "📡 Connected to delivery updates"

// If not connected:
// 1. Verify backend is running (port 4000)
// 2. Check CORS settings in server/index.js
// 3. Verify VITE_API_URL in .env
```

### Jobs Not Loading
```javascript
// Check:
// 1. Tables exist: node server/migrate-delivery.js --verify
// 2. Store ID is correct
// 3. Browser console for errors
// 4. Backend console for API errors
```

### Database Errors
```sql
-- Check if tables exist
SELECT tablename FROM pg_tables 
WHERE tablename LIKE 'delivery_%';

-- Check RLS policies
SELECT * FROM pg_policies 
WHERE tablename LIKE 'delivery_%';
```

## 📚 Documentation

- **Full Docs**: `DELIVERY_HUB_BACKEND.md`
- **Schema**: `src/services/delivery-schema.sql`
- **API Routes**: `server/routes/delivery.js`
- **Frontend Service**: `src/services/deliveryService.js`

## 🎉 Next Steps

1. ✅ Run database migration
2. ✅ Generate test data
3. ✅ Start backend server
4. ✅ Test real-time updates
5. ✅ Create your first delivery job
6. ✅ Assign to a contractor
7. ✅ Track live delivery
8. ✅ View analytics dashboard

## 💡 Tips

- Use the test data generator for realistic demo data
- Monitor browser console for SSE connection status
- Check backend logs for API request details
- Use Supabase Dashboard to view database directly
- SSE auto-reconnects after 5 seconds on disconnect
- All timestamps are in UTC with timezone

## 🚀 Production Checklist

Before going live:
- [ ] Update RLS policies for production
- [ ] Configure proper CORS origins
- [ ] Set up database backups
- [ ] Add API rate limiting
- [ ] Configure monitoring/logging
- [ ] Set up SSL certificates
- [ ] Review security settings
- [ ] Load test SSE connections
- [ ] Set up error tracking
- [ ] Document API for contractors

---

**Need Help?**
- Check `DELIVERY_HUB_BACKEND.md` for detailed docs
- Review code comments in source files
- Check Supabase logs for database issues
- Monitor backend console for API errors
