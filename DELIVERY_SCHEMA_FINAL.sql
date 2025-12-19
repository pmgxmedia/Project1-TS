-- ============================================
-- DELIVERY HUB COMPLETE SCHEMA
-- Copy and paste this ENTIRE file into Supabase SQL Editor
-- Safe to run multiple times
-- ============================================

-- ============================================
-- STEP 1: CREATE ALL TABLES FIRST
-- ============================================

CREATE TABLE IF NOT EXISTS delivery_contractors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL CHECK (type IN ('bike', 'motorcycle', 'car', 'van', 'truck', 'foot')),
  phone VARCHAR(20),
  email VARCHAR(255),
  avatar TEXT,
  rating DECIMAL(3,2) DEFAULT 0.00 CHECK (rating >= 0 AND rating <= 5),
  total_jobs INTEGER DEFAULT 0,
  completed_jobs INTEGER DEFAULT 0,
  active_jobs INTEGER DEFAULT 0,
  status VARCHAR(20) DEFAULT 'available' CHECK (status IN ('available', 'busy', 'offline', 'inactive')),
  current_location JSONB,
  vehicle_info JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS delivery_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  order_id UUID,
  job_number VARCHAR(20) UNIQUE,
  customer_name VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(20) NOT NULL,
  customer_email VARCHAR(255),
  pickup_address TEXT NOT NULL,
  pickup_location JSONB,
  delivery_address TEXT NOT NULL,
  delivery_location JSONB,
  contractor_id UUID REFERENCES delivery_contractors(id) ON DELETE SET NULL,
  status VARCHAR(30) DEFAULT 'pending' CHECK (status IN (
    'pending', 'assigned', 'accepted', 'pickup_started', 'picked_up', 
    'in_transit', 'arrived', 'delivered', 'failed', 'cancelled'
  )),
  priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  distance_km DECIMAL(10,2),
  estimated_time_minutes INTEGER,
  price DECIMAL(10,2),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  assigned_at TIMESTAMP WITH TIME ZONE,
  accepted_at TIMESTAMP WITH TIME ZONE,
  picked_up_at TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  notes TEXT,
  items JSONB,
  proof_of_delivery JSONB,
  delivery_fee DECIMAL(10,2),
  payment_status VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'refunded'))
);

CREATE TABLE IF NOT EXISTS delivery_tracking_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES delivery_jobs(id) ON DELETE CASCADE,
  contractor_id UUID REFERENCES delivery_contractors(id) ON DELETE SET NULL,
  event_type VARCHAR(50) NOT NULL CHECK (event_type IN (
    'job_created', 'job_assigned', 'job_accepted', 'job_rejected',
    'pickup_started', 'arrived_at_pickup', 'picked_up',
    'in_transit', 'arrived_at_delivery', 'delivered',
    'failed', 'cancelled', 'location_update', 'status_update'
  )),
  status VARCHAR(30),
  location JSONB,
  notes TEXT,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS delivery_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  polygon JSONB NOT NULL,
  base_fee DECIMAL(10,2) DEFAULT 0,
  per_km_fee DECIMAL(10,2) DEFAULT 0,
  min_order_amount DECIMAL(10,2) DEFAULT 0,
  max_delivery_time_minutes INTEGER,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS delivery_analytics_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL,
  total_jobs INTEGER DEFAULT 0,
  completed_jobs INTEGER DEFAULT 0,
  failed_jobs INTEGER DEFAULT 0,
  cancelled_jobs INTEGER DEFAULT 0,
  total_revenue DECIMAL(12,2) DEFAULT 0,
  total_distance_km DECIMAL(12,2) DEFAULT 0,
  avg_delivery_time_minutes INTEGER,
  avg_rating DECIMAL(3,2),
  peak_hours JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(store_id, snapshot_date)
);

CREATE TABLE IF NOT EXISTS delivery_contractor_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES delivery_jobs(id) ON DELETE CASCADE,
  contractor_id UUID NOT NULL REFERENCES delivery_contractors(id) ON DELETE CASCADE,
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review TEXT,
  speed_rating INTEGER CHECK (speed_rating >= 1 AND speed_rating <= 5),
  professionalism_rating INTEGER CHECK (professionalism_rating >= 1 AND professionalism_rating <= 5),
  communication_rating INTEGER CHECK (communication_rating >= 1 AND communication_rating <= 5),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- STEP 2: CREATE INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_contractors_store_status ON delivery_contractors(store_id, status);
CREATE INDEX IF NOT EXISTS idx_contractors_type ON delivery_contractors(type);
CREATE INDEX IF NOT EXISTS idx_jobs_store_status ON delivery_jobs(store_id, status);
CREATE INDEX IF NOT EXISTS idx_jobs_contractor ON delivery_jobs(contractor_id);
CREATE INDEX IF NOT EXISTS idx_jobs_order ON delivery_jobs(order_id);
CREATE INDEX IF NOT EXISTS idx_jobs_created ON delivery_jobs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_job_number ON delivery_jobs(job_number);
CREATE INDEX IF NOT EXISTS idx_tracking_job ON delivery_tracking_events(job_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tracking_event_type ON delivery_tracking_events(event_type);
CREATE INDEX IF NOT EXISTS idx_zones_store ON delivery_zones(store_id);
CREATE INDEX IF NOT EXISTS idx_analytics_store_date ON delivery_analytics_snapshots(store_id, snapshot_date DESC);
CREATE INDEX IF NOT EXISTS idx_ratings_contractor ON delivery_contractor_ratings(contractor_id);
CREATE INDEX IF NOT EXISTS idx_ratings_job ON delivery_contractor_ratings(job_id);

-- ============================================
-- STEP 3: CREATE FUNCTIONS (After tables exist)
-- ============================================

CREATE OR REPLACE FUNCTION generate_job_number()
RETURNS TRIGGER AS $$
DECLARE
  date_part VARCHAR(8);
  seq_num INTEGER;
  new_job_number VARCHAR(20);
BEGIN
  date_part := TO_CHAR(NOW(), 'YYYYMMDD');
  SELECT COALESCE(MAX(CAST(SUBSTRING(job_number FROM 13) AS INTEGER)), 0) + 1
  INTO seq_num FROM delivery_jobs WHERE job_number LIKE 'DJ-' || date_part || '-%';
  new_job_number := 'DJ-' || date_part || '-' || LPAD(seq_num::TEXT, 4, '0');
  NEW.job_number := new_job_number;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_contractor_stats()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'assigned' AND NEW.contractor_id IS NOT NULL THEN
      UPDATE delivery_contractors SET 
        active_jobs = active_jobs + 1,
        total_jobs = total_jobs + 1,
        status = 'busy',
        updated_at = NOW()
      WHERE id = NEW.contractor_id;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.status = 'delivered' AND OLD.status != 'delivered' AND NEW.contractor_id IS NOT NULL THEN
      UPDATE delivery_contractors SET 
        completed_jobs = completed_jobs + 1,
        active_jobs = GREATEST(active_jobs - 1, 0),
        updated_at = NOW()
      WHERE id = NEW.contractor_id;
    END IF;
    
    IF NEW.status = 'assigned' AND OLD.status = 'pending' AND NEW.contractor_id IS NOT NULL THEN
      UPDATE delivery_contractors SET 
        active_jobs = active_jobs + 1,
        total_jobs = total_jobs + 1,
        status = 'busy',
        updated_at = NOW()
      WHERE id = NEW.contractor_id;
    END IF;
    
    IF NEW.status IN ('failed', 'cancelled') AND OLD.status NOT IN ('failed', 'cancelled') AND NEW.contractor_id IS NOT NULL THEN
      UPDATE delivery_contractors SET 
        active_jobs = GREATEST(active_jobs - 1, 0),
        updated_at = NOW()
      WHERE id = NEW.contractor_id;
      
      UPDATE delivery_contractors SET status = 'available'
      WHERE id = NEW.contractor_id AND active_jobs = 0;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION log_job_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO delivery_tracking_events (job_id, contractor_id, event_type, status, notes)
    VALUES (NEW.id, NEW.contractor_id, 'status_update', NEW.status,
      'Status changed from ' || COALESCE(OLD.status, 'null') || ' to ' || NEW.status);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_contractor_rating()
RETURNS TRIGGER AS $$
DECLARE 
  new_avg_rating DECIMAL(3,2);
BEGIN
  SELECT AVG(rating)::DECIMAL(3,2) INTO new_avg_rating
  FROM delivery_contractor_ratings WHERE contractor_id = NEW.contractor_id;
  
  UPDATE delivery_contractors 
  SET rating = COALESCE(new_avg_rating, 0), updated_at = NOW()
  WHERE id = NEW.contractor_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- STEP 4: CREATE TRIGGERS (After functions exist)
-- ============================================

DROP TRIGGER IF EXISTS trigger_generate_job_number ON delivery_jobs;
CREATE TRIGGER trigger_generate_job_number
  BEFORE INSERT ON delivery_jobs FOR EACH ROW
  WHEN (NEW.job_number IS NULL)
  EXECUTE FUNCTION generate_job_number();

DROP TRIGGER IF EXISTS trigger_update_contractor_stats ON delivery_jobs;
CREATE TRIGGER trigger_update_contractor_stats
  AFTER INSERT OR UPDATE ON delivery_jobs FOR EACH ROW
  EXECUTE FUNCTION update_contractor_stats();

DROP TRIGGER IF EXISTS trigger_log_job_status_change ON delivery_jobs;
CREATE TRIGGER trigger_log_job_status_change
  AFTER UPDATE ON delivery_jobs FOR EACH ROW
  EXECUTE FUNCTION log_job_status_change();

DROP TRIGGER IF EXISTS trigger_update_contractor_rating ON delivery_contractor_ratings;
CREATE TRIGGER trigger_update_contractor_rating
  AFTER INSERT ON delivery_contractor_ratings FOR EACH ROW
  EXECUTE FUNCTION update_contractor_rating();

DROP TRIGGER IF EXISTS trigger_contractors_updated_at ON delivery_contractors;
CREATE TRIGGER trigger_contractors_updated_at 
  BEFORE UPDATE ON delivery_contractors FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trigger_jobs_updated_at ON delivery_jobs;
CREATE TRIGGER trigger_jobs_updated_at 
  BEFORE UPDATE ON delivery_jobs FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trigger_zones_updated_at ON delivery_zones;
CREATE TRIGGER trigger_zones_updated_at 
  BEFORE UPDATE ON delivery_zones FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- STEP 5: CREATE VIEWS (After tables exist)
-- ============================================

CREATE OR REPLACE VIEW delivery_analytics_realtime AS
SELECT 
  j.store_id,
  COUNT(*) FILTER (WHERE j.status = 'delivered') as completed_today,
  COUNT(*) FILTER (WHERE j.status IN ('pending', 'assigned', 'accepted', 'pickup_started', 'picked_up', 'in_transit', 'arrived')) as active_jobs,
  COUNT(*) FILTER (WHERE j.status = 'failed') as failed_today,
  COUNT(*) FILTER (WHERE j.status = 'cancelled') as cancelled_today,
  COALESCE(SUM(j.delivery_fee) FILTER (WHERE j.status = 'delivered'), 0) as revenue_today,
  AVG(EXTRACT(EPOCH FROM (j.delivered_at - j.created_at))/60) FILTER (WHERE j.status = 'delivered') as avg_delivery_time_minutes,
  COALESCE(SUM(j.distance_km) FILTER (WHERE j.status = 'delivered'), 0) as total_distance_today,
  COUNT(DISTINCT j.contractor_id) FILTER (WHERE j.status IN ('assigned', 'accepted', 'pickup_started', 'picked_up', 'in_transit', 'arrived')) as active_contractors
FROM delivery_jobs j 
WHERE DATE(j.created_at) = CURRENT_DATE 
GROUP BY j.store_id;

CREATE OR REPLACE VIEW contractor_performance AS
SELECT 
  c.id, c.store_id, c.name, c.type, c.rating, c.completed_jobs, c.active_jobs, c.status,
  COUNT(r.id) as total_ratings,
  AVG(r.speed_rating) as avg_speed_rating,
  AVG(r.professionalism_rating) as avg_professionalism_rating,
  AVG(r.communication_rating) as avg_communication_rating,
  AVG(EXTRACT(EPOCH FROM (j.delivered_at - j.created_at))/60) as avg_delivery_time_minutes,
  SUM(j.distance_km) as total_distance_km
FROM delivery_contractors c
LEFT JOIN delivery_contractor_ratings r ON c.id = r.contractor_id
LEFT JOIN delivery_jobs j ON c.id = j.contractor_id AND j.status = 'delivered'
GROUP BY c.id, c.store_id, c.name, c.type, c.rating, c.completed_jobs, c.active_jobs, c.status;

-- ============================================
-- STEP 6: ENABLE ROW LEVEL SECURITY
-- ============================================

ALTER TABLE delivery_contractors ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_tracking_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_analytics_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_contractor_ratings ENABLE ROW LEVEL SECURITY;

-- ============================================
-- STEP 7: CREATE RLS POLICIES
-- ============================================

DO $$ 
BEGIN
  -- Drop existing policies if they exist
  DROP POLICY IF EXISTS "Store owners manage contractors" ON delivery_contractors;
  DROP POLICY IF EXISTS "Store owners manage jobs" ON delivery_jobs;
  DROP POLICY IF EXISTS "Store owners view tracking" ON delivery_tracking_events;
  DROP POLICY IF EXISTS "Store owners manage zones" ON delivery_zones;
  DROP POLICY IF EXISTS "Store owners view analytics" ON delivery_analytics_snapshots;
  DROP POLICY IF EXISTS "Store owners manage ratings" ON delivery_contractor_ratings;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

CREATE POLICY "Store owners manage contractors" ON delivery_contractors FOR ALL
  USING (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));

CREATE POLICY "Store owners manage jobs" ON delivery_jobs FOR ALL
  USING (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));

CREATE POLICY "Store owners view tracking" ON delivery_tracking_events FOR SELECT
  USING (job_id IN (SELECT id FROM delivery_jobs WHERE store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())));

CREATE POLICY "Store owners manage zones" ON delivery_zones FOR ALL
  USING (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));

CREATE POLICY "Store owners view analytics" ON delivery_analytics_snapshots FOR ALL
  USING (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));

CREATE POLICY "Store owners manage ratings" ON delivery_contractor_ratings FOR ALL
  USING (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));

-- ============================================
-- VERIFICATION
-- ============================================

-- Check that all tables were created
SELECT 'Tables Created:' as status;
SELECT tablename FROM pg_tables 
WHERE tablename LIKE 'delivery_%' 
ORDER BY tablename;

-- Check that all functions were created
SELECT 'Functions Created:' as status;
SELECT routine_name FROM information_schema.routines 
WHERE routine_name LIKE '%job%' OR routine_name LIKE '%contractor%' 
ORDER BY routine_name;

-- Check that all triggers were created
SELECT 'Triggers Created:' as status;
SELECT trigger_name, event_object_table 
FROM information_schema.triggers 
WHERE trigger_name LIKE 'trigger_%delivery%' OR trigger_name LIKE '%contractor%' OR trigger_name LIKE '%job%'
ORDER BY event_object_table, trigger_name;
