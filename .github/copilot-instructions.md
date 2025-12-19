# TradeStack - AI Coding Agent Instructions

## Project Overview
TradeStack is a multi-store marketplace platform with integrated delivery management. React + Vite frontend, Express.js backend, Supabase (PostgreSQL) database. The architecture uses a dual-path data access pattern: direct Supabase client for auth + backend API proxy for privileged operations.

## Architecture & Data Flow

### Dual Data Access Pattern
- **Direct Supabase** (`src/services/supabaseClient.js`): Auth only - JWT tokens, session management
- **Backend API** (`src/lib/api.js` → `server/routes/api.js`): ALL database operations (stores, products, orders)
- **Service role key**: Backend uses `SUPABASE_SERVICE_KEY` to bypass RLS for admin operations
- **Auth verification**: Optional - backend checks Bearer token via `server/middleware/auth.js` when provided

### Delivery Service Architecture
**Two implementations exist - check which is active:**
- **Simple** (`deliveryServiceSimple.js`): Adds delivery columns to `orders` table - minimal complexity
- **Full** (`deliveryService.js` + `server/routes/delivery.js`): Dedicated tables (`delivery_jobs`, `delivery_contractors`) with SSE real-time updates
- **Real-time**: SSE stream at `/api/delivery/stream/:storeId` broadcasts 11 event types (job_created, job_updated, contractor_location_update, etc.)
- **Auto-reconnection**: Client reconnects after 5s on error - handle in useEffect cleanup

### Store Identity Pattern (CRITICAL)
Stores use THREE identifiers interchangeably - APIs accept any:
- `id` (UUID) - database primary key
- `slug` - URL-friendly (e.g., 'acme-market')
- `publicId` - legacy field (often equals slug)

**When passing store objects, preserve ALL fields** (see [App.jsx:89-110](src/App.jsx#L89-L110)):
```javascript
const store = {
  id: response.store.id,           // UUID - required
  slug: response.store.slug,        // for routes
  publicId: response.store.slug,    // legacy compat
  owner_id: response.store.owner_id, // delivery service needs this
  // ... preserve all DB fields (logo, hero_image, status, etc.)
}
```

## Development Workflow

### Environment Setup
Frontend `.env`:
```env
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

Backend `server/.env`:
```env
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_KEY=eyJhbGciOi...  # service_role key
PORT=4000
```

### Running Locally
```powershell
# Terminal 1 - Backend (must start first)
cd server
npm install  # if first time
npm run dev  # nodemon on :4000

# Terminal 2 - Frontend
npm install  # if first time  
npm run dev  # Vite dev server on :5173
```

### Database Setup
**Option 1 - Via Supabase UI** (recommended):
1. Copy `supabase/schema.sql` to Supabase SQL Editor
2. Run it to create base tables (stores, products, orders, customers, invitations)
3. Apply migrations from `supabase/migrations/*.sql` (add_delivery_tables, add_password_column, etc.)

**Option 2 - Via scripts**:
- `node server/migrate.js` - requires `DATABASE_URL` env var with Postgres connection string
- `node server/migrate-delivery.js` - sets up delivery tables
- `node server/check-delivery-tables.js` - verifies delivery schema

### API Proxy
[vite.config.js](vite.config.js) proxies `/api/*` to `http://localhost:4000`. Override with `VITE_API_BASE` env var if backend runs elsewhere.

## Code Conventions

### Component State Management
- **Granular useState**: Multiple calls over single large object ([App.jsx:21-38](src/App.jsx#L21-L38) has 15+ state variables)
- **Boolean state naming**: `showRegistration`, `isAdminAuthenticated`, `showManagement` - use `show*` for modals
- **Modal pattern**: Boolean toggle + dedicated component (see `LoginModal.jsx`, `StoreRegistration.jsx`)
- **1700+ line components**: [App.jsx](src/App.jsx) orchestrates many modals - extract to context/reducer if adding more

### Error Handling & User Feedback
Use centralized dialog pattern from [App.jsx:42-45](src/App.jsx#L42-L45):
```javascript
const showAlert = (title, message, type = 'info') => {
  setDialogConfig({ type, title, message })
  setShowDialog(true)
}
```

**API Response Conventions:**
- Success: `{ success: true, store: {...} }` or `{ stores: [...] }`
- Error: `{ error: 'descriptive message' }`
- Backend logs ALL requests with emoji prefixes: `🔐 POST /auth/login`, `✅ Store created`, `❌ Database error`

### Styling (NO Tailwind)
- **Custom CSS per component**: `DeliveryHub.jsx` → `DeliveryHub.css` (not modules, just matching names)
- **CSS Variables** in [src/index.css](src/index.css): `--bg`, `--surface`, `--border`, `--text-strong`, `--text-muted`, `--brand`
- **Semantic classes**: `.stat-card`, `.field`, `.btn`, `.form-card`, `.delivery-header`
- **Ignore** `tailwindcss` in package.json - it's not used anywhere

### API Request Pattern
[src/lib/api.js](src/lib/api.js#L6-L30) standard flow:
1. Get Supabase session token (if available)
2. Log request: `console.log('🌐 Request GET /api/stores')`
3. Fetch with Bearer token in Authorization header
4. Log response: `console.log('📦 Response data:', responseData)`
5. Always destructure arrays: `const { stores } = await fetchStores()` not `const stores = ...`

### React Patterns
- **Hook imports**: `import { useState, useEffect, useCallback } from 'react'`
- **Event handlers**: Prefix with `handle` - `handleLogin`, `handleCreateStore`, `handleRealtimeUpdate`
- **useEffect cleanup**: Return disconnect/cleanup function for SSE, intervals, listeners
- **useCallback**: Wrap handlers referenced in useEffect deps ([DeliveryHub.jsx:53-77](src/components/DeliveryHub.jsx#L53-L77))

### Password Security
[server/routes/api.js](server/routes/api.js) uses bcrypt:
- Registration: `bcrypt.hash(password, 10)` before storing
- Login: `bcrypt.compare(plaintext, hash)` for verification
- **Never store plaintext** - password field must be hashed

## Key Files Reference

### Frontend Architecture
- [src/App.jsx](src/App.jsx) - Main shell, modal orchestration (1764 lines)
- [src/lib/api.js](src/lib/api.js) - ALL backend API calls (fetchStores, createProduct, loginStore, etc.)
- [src/services/supabaseClient.js](src/services/supabaseClient.js) - Auth-only Supabase client
- [src/components/ManagementInterface.jsx](src/components/ManagementInterface.jsx) - Store owner dashboard
- [src/components/DeliveryHub.jsx](src/components/DeliveryHub.jsx) - Delivery management UI (1434 lines)

### Backend Architecture
- [server/index.js](server/index.js) - Express setup, mounts `/api` and `/api/delivery` routers
- [server/routes/api.js](server/routes/api.js) - Auth, stores, products, orders, invitations CRUD (854 lines)
- [server/routes/delivery.js](server/routes/delivery.js) - SSE stream, delivery jobs, contractors, analytics (717 lines)
- [server/supabaseClient.js](server/supabaseClient.js) - Admin Supabase client with service_role key

### Database & Schemas
- [supabase/schema.sql](supabase/schema.sql) - Base tables (stores, products, orders, customers, invitations)
- [supabase/migrations/](supabase/migrations/) - Incremental changes (add_delivery_tables, add_password_column, add_phone_column, add_hero_fields)
- [src/services/delivery-schema.sql](src/services/delivery-schema.sql) - Full delivery system (contractors, jobs, tracking, analytics)

## Common Gotchas

1. **Store ID confusion**: Functions accept `id`, `slug`, OR `publicId` - check which is passed when debugging
2. **SSE cleanup**: Always return cleanup function in useEffect or memory leaks occur
3. **Delivery implementation**: Check imports - `deliveryServiceSimple` vs `deliveryService` use different APIs
4. **Password masking in logs**: Use `{ ...data, password: '***' }` when logging - never expose plaintext
5. **Emoji logging**: Backend uses emoji prefixes extensively - `🔐 🌐 📦 ✅ ❌` - useful for debugging
6. **CORS in production**: [server/index.js](server/index.js) uses `cors()` with no restrictions - configure for production
7. **No TypeScript**: Despite `.d.ts` types in packages, project is pure JavaScript - no type checking
8. **Frontend direct DB access**: Supabase client exists but is ONLY for auth - all data goes through backend API
