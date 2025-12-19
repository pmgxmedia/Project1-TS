# Apply Delivery Providers Migration

Your application is trying to access a `delivery_providers` table that doesn't exist yet. You need to apply the migration to create it.

## ⚡ Quick Fix - Two Options

---

## Option A: Automated Script

Run the migration script from your terminal:

```powershell
# Navigate to server directory
cd E:\ProjectHome\project1\server

# Set your Supabase service role key (get from Supabase Dashboard > Settings > API)
$env:SUPABASE_SERVICE_ROLE_KEY="your-service-role-key-here"

# Run the migration script
node apply-delivery-providers-migration.js
```

**Note:** This method requires the service role key and may not work if direct SQL execution is disabled.

---

## Option B: Manual SQL Editor (RECOMMENDED)

This is the most reliable method:

### Step 1: Access Supabase SQL Editor
1. Go to: https://aqnniyovfzembaqtldhf.supabase.co/project/_/sql
2. Click "New Query"

### Step 2: Copy and Paste the Migration SQL

Copy ALL the SQL from `E:\ProjectHome\project1\supabase\migrations\add_delivery_providers.sql` and paste it into the SQL Editor.

Or copy this complete SQL:

```sql
-- Delivery Service Providers Table
CREATE TABLE IF NOT EXISTS delivery_providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  business_name VARCHAR(255) NOT NULL,
  business_address TEXT,
  service_area TEXT,
  base_fee DECIMAL(10,2) DEFAULT 5.00,
  per_km_rate DECIMAL(10,2) DEFAULT 1.50,
  min_order_value DECIMAL(10,2) DEFAULT 0.00,
  rating DECIMAL(3,2) DEFAULT 0.00,
  total_deliveries INTEGER DEFAULT 0,
  status VARCHAR(50) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Delivery Requests Table (store requests delivery from provider)
CREATE TABLE IF NOT EXISTS delivery_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_number VARCHAR(50) UNIQUE NOT NULL,
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  provider_id UUID NOT NULL REFERENCES delivery_providers(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  pickup_address TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  customer_name VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(50) NOT NULL,
  package_description TEXT,
  package_weight DECIMAL(10,2),
  delivery_instructions TEXT,
  estimated_fee DECIMAL(10,2),
  final_fee DECIMAL(10,2),
  distance_km DECIMAL(10,2),
  status VARCHAR(50) DEFAULT 'pending',
  priority VARCHAR(20) DEFAULT 'normal',
  requested_at TIMESTAMP DEFAULT NOW(),
  accepted_at TIMESTAMP,
  rejected_at TIMESTAMP,
  picked_up_at TIMESTAMP,
  delivered_at TIMESTAMP,
  cancelled_at TIMESTAMP,
  rejection_reason TEXT,
  provider_notes TEXT,
  current_location JSONB,
  tracking_updates JSONB[],
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Delivery Request Status History
CREATE TABLE IF NOT EXISTS delivery_request_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES delivery_requests(id) ON DELETE CASCADE,
  status VARCHAR(50) NOT NULL,
  notes TEXT,
  location JSONB,
  created_by VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_delivery_providers_email ON delivery_providers(email);
CREATE INDEX IF NOT EXISTS idx_delivery_providers_status ON delivery_providers(status);
CREATE INDEX IF NOT EXISTS idx_delivery_requests_store ON delivery_requests(store_id);
CREATE INDEX IF NOT EXISTS idx_delivery_requests_provider ON delivery_requests(provider_id);
CREATE INDEX IF NOT EXISTS idx_delivery_requests_status ON delivery_requests(status);
CREATE INDEX IF NOT EXISTS idx_delivery_requests_order ON delivery_requests(order_id);
CREATE INDEX IF NOT EXISTS idx_delivery_request_history_request ON delivery_request_history(request_id);

-- Auto-update timestamps
CREATE OR REPLACE FUNCTION update_delivery_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER delivery_providers_updated
  BEFORE UPDATE ON delivery_providers
  FOR EACH ROW
  EXECUTE FUNCTION update_delivery_timestamp();

CREATE TRIGGER delivery_requests_updated
  BEFORE UPDATE ON delivery_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_delivery_timestamp();

-- Auto-generate request numbers
CREATE OR REPLACE FUNCTION generate_request_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.request_number IS NULL THEN
    NEW.request_number := 'DR-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || 
                         LPAD(NEXTVAL('delivery_request_seq')::TEXT, 4, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE IF NOT EXISTS delivery_request_seq;

CREATE TRIGGER generate_delivery_request_number
  BEFORE INSERT ON delivery_requests
  FOR EACH ROW
  EXECUTE FUNCTION generate_request_number();

-- Track status changes
CREATE OR REPLACE FUNCTION log_delivery_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status != OLD.status THEN
    INSERT INTO delivery_request_history (request_id, status, notes, created_by)
    VALUES (NEW.id, NEW.status, 'Status changed from ' || OLD.status || ' to ' || NEW.status, 'system');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER track_delivery_status_changes
  AFTER UPDATE ON delivery_requests
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION log_delivery_status_change();
```

### Step 3: Run the Query
Click the "Run" button or press `Ctrl+Enter`

### Step 4: Verify Success
You should see "Success. No rows returned" - this is normal for CREATE TABLE statements.

---

## 🔍 Verify the Migration Worked

Run this query in the SQL Editor to confirm:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('delivery_providers', 'delivery_requests', 'delivery_request_history');
```

You should see all 3 tables listed.

---

## ✅ After Migration

Once the migration is complete:

1. Refresh your application in the browser
2. The "Error loading contractors" should be gone
3. You'll be able to allocate delivery jobs

---

## 📝 What This Migration Creates

- **delivery_providers**: Service providers who can accept delivery requests
- **delivery_requests**: Delivery job requests from stores to providers  
- **delivery_request_history**: Audit log of status changes
- Related indexes, triggers, and functions for automation

---

## 🆘 Still Having Issues?

If you continue to see errors after applying the migration:

1. Check the Supabase API settings (Settings > API) to ensure the API is enabled
2. Verify RLS policies allow reading from delivery_providers
3. Clear your browser cache and reload the application
4. Check browser console for any new errors
