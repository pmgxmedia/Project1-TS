# Delivery Hub Backend Documentation

## Overview
Complete backend infrastructure for the Delivery Hub with real-time updates, persistent data storage, and comprehensive analytics.

## Architecture

### Database Schema (`src/services/delivery-schema.sql`)
Comprehensive PostgreSQL schema with:
- **delivery_contractors**: Contractor profiles, ratings, and status
- **delivery_jobs**: Delivery job tracking with full lifecycle
- **delivery_tracking_events**: Real-time event logging
- **delivery_zones**: Geographic delivery zone management
- **delivery_analytics_snapshots**: Daily analytics aggregation
- **delivery_contractor_ratings**: Detailed rating system

### Backend API (`server/routes/delivery.js`)
RESTful API with Server-Sent Events (SSE) for real-time updates:
- **Jobs CRUD**: Create, read, update, delete delivery jobs
- **Contractors CRUD**: Manage delivery contractors
- **Real-time Tracking**: Live location updates via SSE
- **Analytics**: Real-time and historical analytics
- **Ratings**: Contractor performance ratings

### Frontend Service (`src/services/deliveryService.js`)
Client-side API wrapper with:
- HTTP request handling
- SSE connection management
- Automatic reconnection logic
- Utility functions (distance calculation, pricing, etc.)

## Setup Instructions

### 1. Database Setup

Run the schema migration:
```bash
# Using Supabase CLI
supabase db reset

# Or manually via psql
psql -U postgres -d your_database -f src/services/delivery-schema.sql
```

### 2. Environment Variables

Add to your `.env` file:
```env
# Existing Supabase config
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_anon_key

# API endpoint (optional, defaults to localhost:4000)
VITE_API_URL=http://localhost:4000/api/delivery
```

### 3. Start the Backend

```bash
cd server
npm install
npm start
```

Server will run on `http://localhost:4000`

### 4. Start the Frontend

```bash
npm run dev
```

## API Endpoints

### Real-time Updates
- `GET /api/delivery/stream/:storeId` - SSE stream for live updates

### Jobs
- `GET /api/delivery/jobs/:storeId` - List all jobs
- `GET /api/delivery/jobs/:storeId/:jobId` - Get job details
- `POST /api/delivery/jobs/:storeId` - Create new job
- `PUT /api/delivery/jobs/:storeId/:jobId` - Update job
- `POST /api/delivery/jobs/:storeId/:jobId/assign` - Assign contractor
- `POST /api/delivery/jobs/:storeId/:jobId/location` - Update location
- `POST /api/delivery/jobs/:storeId/:jobId/cancel` - Cancel job
- `DELETE /api/delivery/jobs/:storeId/:jobId` - Delete job

### Contractors
- `GET /api/delivery/contractors/:storeId` - List contractors
- `GET /api/delivery/contractors/:storeId/:contractorId` - Get contractor
- `POST /api/delivery/contractors/:storeId` - Create contractor
- `PUT /api/delivery/contractors/:storeId/:contractorId` - Update contractor
- `POST /api/delivery/contractors/:storeId/:contractorId/location` - Update location
- `DELETE /api/delivery/contractors/:storeId/:contractorId` - Delete contractor

### Analytics
- `GET /api/delivery/analytics/:storeId/realtime` - Real-time metrics
- `GET /api/delivery/analytics/:storeId/history?days=7` - Historical data
- `GET /api/delivery/analytics/:storeId/contractors` - Contractor performance

### Tracking
- `GET /api/delivery/tracking/:storeId/:jobId` - Get tracking history

### Ratings
- `GET /api/delivery/ratings/:storeId/contractor/:contractorId` - Contractor ratings
- `POST /api/delivery/ratings/:storeId` - Submit rating

### Zones
- `GET /api/delivery/zones/:storeId` - List delivery zones
- `POST /api/delivery/zones/:storeId` - Create zone
- `PUT /api/delivery/zones/:storeId/:zoneId` - Update zone
- `DELETE /api/delivery/zones/:storeId/:zoneId` - Delete zone

## Real-time Updates

The system uses **Server-Sent Events (SSE)** for live updates:

### Event Types
- `job_created` - New job created
- `job_updated` - Job status/details updated
- `job_assigned` - Job assigned to contractor
- `job_cancelled` - Job cancelled
- `job_deleted` - Job deleted
- `job_location_update` - Live location update
- `contractor_created` - New contractor added
- `contractor_updated` - Contractor updated
- `contractor_deleted` - Contractor removed
- `contractor_location_update` - Contractor location update
- `rating_created` - New rating submitted

### Frontend Integration
```javascript
import deliveryService from './services/deliveryService'

// Connect to updates
deliveryService.connectToUpdates(storeId, (eventType, data) => {
  console.log('Received:', eventType, data)
  // Handle update
})

// Disconnect when done
deliveryService.disconnectFromUpdates(storeId)
```

## Database Features

### Auto-Generated Job Numbers
Format: `DJ-YYYYMMDD-0001`
- Automatically incremented daily
- Unique constraint enforced

### Automatic Triggers
1. **Contractor Stats Update**: Updates active/completed job counts
2. **Status Change Logging**: Logs all job status transitions
3. **Rating Aggregation**: Recalculates contractor ratings
4. **Timestamp Management**: Auto-updates `updated_at` fields

### Row-Level Security (RLS)
All tables have RLS policies:
- Store owners can only access their own data
- Authenticated users only
- Prevents unauthorized access

### Views
- `delivery_analytics_realtime`: Live analytics dashboard
- `contractor_performance`: Detailed contractor metrics

## Data Models

### Job Lifecycle
```
pending → assigned → accepted → pickup_started → 
picked_up → in_transit → arrived → delivered
```

Alternative paths:
- `pending → cancelled`
- `assigned → failed`

### Contractor Status
- `available` - Ready for jobs
- `busy` - Currently on delivery
- `offline` - Not working
- `inactive` - Deactivated

### Job Priority
- `low` - Standard delivery
- `normal` - Regular priority
- `high` - Priority delivery
- `urgent` - Immediate delivery

## Analytics

### Real-time Metrics
- Active jobs count
- Completed jobs today
- Revenue today
- Average delivery time
- Total distance covered
- Active contractors

### Historical Analytics
- Daily snapshots
- 7-day trends
- Peak hours analysis
- Performance metrics

## Security

### Authentication
- Supabase authentication required
- Store-based authorization
- RLS policies enforced

### Data Validation
- SQL CHECK constraints
- Required field validation
- Status enum validation
- Rating range validation (1-5)

## Testing

### Create Test Data
```javascript
// Create test contractor
await deliveryService.createContractor(storeId, {
  name: 'John Doe',
  type: 'motorcycle',
  phone: '+27 82 123 4567',
  email: 'john@example.com',
  status: 'available'
})

// Create test job
await deliveryService.createJob(storeId, {
  customer_name: 'Jane Smith',
  customer_phone: '+27 81 234 5678',
  pickup_address: '123 Main St',
  delivery_address: '456 Oak Ave',
  delivery_fee: 50.00,
  priority: 'normal'
})
```

### Monitor Real-time Updates
Open browser console and watch for:
```
📡 Connected to delivery updates
📡 Received job_created: {...}
```

## Performance Optimization

### Database Indexes
- Composite indexes on `(store_id, status)`
- Created_at indexes for time-based queries
- Foreign key indexes

### Query Optimization
- Limit results with `limit` parameter
- Filter by status, contractor, date
- Use views for complex analytics

### SSE Connection Management
- Automatic reconnection on disconnect
- 5-second reconnection delay
- Client cleanup on unmount

## Troubleshooting

### SSE Not Connecting
1. Check CORS configuration in `server/index.js`
2. Verify `VITE_API_URL` environment variable
3. Check browser console for connection errors

### Jobs Not Updating
1. Verify SSE connection established
2. Check real-time update handler
3. Confirm store ID matches

### Database Errors
1. Run schema migration
2. Check RLS policies
3. Verify authentication

## Future Enhancements

### Planned Features
- [ ] WebSocket support for bidirectional communication
- [ ] Geofencing for delivery zones
- [ ] Route optimization
- [ ] Push notifications
- [ ] Mobile app integration
- [ ] Contractor mobile app
- [ ] Customer tracking portal
- [ ] Advanced analytics (ML predictions)
- [ ] Multi-language support
- [ ] Export reports (PDF, Excel)

### Scalability
- Redis caching for analytics
- Read replicas for reporting
- Message queue for background jobs
- CDN for static assets

## Support

For issues or questions:
1. Check database logs: `supabase logs`
2. Check server logs: Backend console output
3. Check browser console: Frontend errors
4. Review API documentation above

## License

Proprietary - TradeStack Platform
