-- ============================================
-- DELIVERY HUB DATABASE SCHEMA - COMPLETE & ERROR FREE
-- Run this entire script in Supabase SQL Editor
-- ============================================

-- ============================================
-- STEP 1: CLEAN UP (Safe to run multiple times)
-- ============================================

-- Drop views first (they depend on tables)
DROP VIEW IF EXISTS contractor_performance CASCADE;
DROP VIEW IF EXISTS delivery_analytics_realtime CASCADE;

-- Drop all triggers
DO $$ 
BEGIN
  DROP TRIGGER IF EXISTS trigger_zones_updated_at ON delivery_zones;
  DROP TRIGGER IF EXISTS trigger_jobs_updated_at ON delivery_jobs;
  DROP TRIGGER IF EXISTS trigger_contractors_updated_at ON delivery_contractors;
  DROP TRIGGER IF EXISTS trigger_update_contractor_rating ON delivery_contractor_ratings;
  DROP TRIGGER IF EXISTS trigger_log_job_status_change ON delivery_jobs;
  DROP TRIGGER IF EXISTS trigger_update_contractor_stats ON delivery_jobs;
  DROP TRIGGER IF EXISTS trigger_generate_job_number ON delivery_jobs;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- Drop all functions
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
DROP FUNCTION IF EXISTS update_contractor_rating() CASCADE;
DROP FUNCTION IF EXISTS log_job_status_change() CASCADE;
DROP FUNCTION IF EXISTS update_contractor_stats() CASCADE;
DROP FUNCTION IF EXISTS generate_job_number() CASCADE;

-- ============================================
-- STEP 2: CREATE TABLES
-- ============================================

-- CONTRACTORS TABLE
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
  current_location JSONB, -- { lat: number, lng: number }
  vehicle_info JSONB, -- { plate: string, model: string, color: string }
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for quick contractor lookups
CREATE INDEX idx_contractors_store_status ON delivery_contractors(store_id, status);
CREATE INDEX idx_contractors_type ON delivery_contractors(type);

-- ============================================
-- DELIVERY JOBS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS delivery_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  job_number VARCHAR(20) UNIQUE NOT NULL, -- Auto-generated: DJ-YYYYMMDD-XXXX
  
  -- Customer Information
  customer_name VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(20) NOT NULL,
  customer_email VARCHAR(255),
  
  -- Addresses
  pickup_address TEXT NOT NULL,
  pickup_location JSONB, -- { lat: number, lng: number }
  delivery_address TEXT NOT NULL,
  delivery_location JSONB, -- { lat: number, lng: number }
  
  -- Job Details
  contractor_id UUID REFERENCES delivery_contractors(id) ON DELETE SET NULL,
  status VARCHAR(30) DEFAULT 'pending' CHECK (status IN (
    'pending', 'assigned', 'accepted', 'pickup_started', 'picked_up', 
    'in_transit', 'arrived', 'delivered', 'failed', 'cancelled'
  )),
  priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  
  -- Metrics
  distance_km DECIMAL(10,2),
  estimated_time_minutes INTEGER,
  price DECIMAL(10,2),
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  assigned_at TIMESTAMP WITH TIME ZONE,
  accepted_at TIMESTAMP WITH TIME ZONE,
  picked_up_at TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Additional data
  notes TEXT,
  items JSONB, -- Array of items being delivered
  proof_of_delivery JSONB, -- { signature: string, photo: string, notes: string }
  
  -- Payment tracking
  delivery_fee DECIMAL(10,2),
  payment_status VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'refunded'))
);

-- Indexes for performance
CREATE INDEX idx_jobs_store_status ON delivery_jobs(store_id, status);
CREATE INDEX idx_jobs_contractor ON delivery_jobs(contractor_id);
CREATE INDEX idx_jobs_order ON delivery_jobs(order_id);
CREATE INDEX idx_jobs_created ON delivery_jobs(created_at DESC);
CREATE INDEX idx_jobs_job_number ON delivery_jobs(job_number);

-- ============================================
-- TRACKING EVENTS TABLE
-- ============================================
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
  location JSONB, -- { lat: number, lng: number }
  notes TEXT,
  metadata JSONB, -- Additional event data
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for tracking history
CREATE INDEX idx_tracking_job ON delivery_tracking_events(job_id, created_at DESC);
CREATE INDEX idx_tracking_event_type ON delivery_tracking_events(event_type);

-- ============================================
-- DELIVERY ZONES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS delivery_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  polygon JSONB NOT NULL, -- Array of { lat, lng } coordinates defining the zone
  base_fee DECIMAL(10,2) DEFAULT 0,
  per_km_fee DECIMAL(10,2) DEFAULT 0,
  min_order_amount DECIMAL(10,2) DEFAULT 0,
  max_delivery_time_minutes INTEGER,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_zones_store ON delivery_zones(store_id);

-- ============================================
-- ANALYTICS SNAPSHOTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS delivery_analytics_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL,
  
  -- Daily metrics
  total_jobs INTEGER DEFAULT 0,
  completed_jobs INTEGER DEFAULT 0,
  failed_jobs INTEGER DEFAULT 0,
  cancelled_jobs INTEGER DEFAULT 0,
  
  total_revenue DECIMAL(12,2) DEFAULT 0,
  total_distance_km DECIMAL(12,2) DEFAULT 0,
  
  avg_delivery_time_minutes INTEGER,
  avg_rating DECIMAL(3,2),
  
  -- Peak hours data
  peak_hours JSONB, -- { hour: count } mapping
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(store_id, snapshot_date)
);

CREATE INDEX idx_analytics_store_date ON delivery_analytics_snapshots(store_id, snapshot_date DESC);

-- ============================================
-- CONTRACTOR RATINGS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS delivery_contractor_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES delivery_jobs(id) ON DELETE CASCADE,
  contractor_id UUID NOT NULL REFERENCES delivery_contractors(id) ON DELETE CASCADE,
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review TEXT,
  
  -- Rating categories
  speed_rating INTEGER CHECK (speed_rating >= 1 AND speed_rating <= 5),
  professionalism_rating INTEGER CHECK (professionalism_rating >= 1 AND professionalism_rating <= 5),
  communication_rating INTEGER CHECK (communication_rating >= 1 AND communication_rating <= 5),
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_ratings_contractor ON delivery_contractor_ratings(contractor_id);
CREATE INDEX idx_ratings_job ON delivery_contractor_ratings(job_id);

-- ============================================
-- FUNCTIONS AND TRIGGERS
-- ============================================

-- Function to auto-generate job numbers
CREATE OR REPLACE FUNCTION generate_job_number()
RETURNS TRIGGER AS $$
DECLARE
  date_part VARCHAR(8);
  seq_num INTEGER;
  new_job_number VARCHAR(20);
BEGIN
  -- Format: DJ-YYYYMMDD-0001
  date_part := TO_CHAR(NOW(), 'YYYYMMDD');
  
  -- Get next sequence number for today
  SELECT COALESCE(MAX(CAST(SUBSTRING(job_number FROM 13) AS INTEGER)), 0) + 1
  INTO seq_num
  FROM delivery_jobs
  WHERE job_number LIKE 'DJ-' || date_part || '-%';
  
  new_job_number := 'DJ-' || date_part || '-' || LPAD(seq_num::TEXT, 4, '0');
  NEW.job_number := new_job_number;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_generate_job_number
  BEFORE INSERT ON delivery_jobs
  FOR EACH ROW
  WHEN (NEW.job_number IS NULL)
  EXECUTE FUNCTION generate_job_number();

-- Function to update contractor stats
CREATE OR REPLACE FUNCTION update_contractor_stats()
RETURNS TRIGGER AS $$
BEGIN
  -- When job status changes to 'delivered'
  IF NEW.status = 'delivered' AND OLD.status != 'delivered' THEN
    UPDATE delivery_contractors
    SET 
      completed_jobs = completed_jobs + 1,
      active_jobs = GREATEST(active_jobs - 1, 0),
      updated_at = NOW()
    WHERE id = NEW.contractor_id;
  END IF;
  
  -- When job is assigned
  IF NEW.status = 'assigned' AND OLD.status = 'pending' THEN
    UPDATE delivery_contractors
    SET 
      active_jobs = active_jobs + 1,
      total_jobs = total_jobs + 1,
      status = 'busy',
      updated_at = NOW()
    WHERE id = NEW.contractor_id;
  END IF;
  
  -- When job fails or is cancelled
  IF (NEW.status IN ('failed', 'cancelled')) AND (OLD.status NOT IN ('failed', 'cancelled')) THEN
    UPDATE delivery_contractors
    SET 
      active_jobs = GREATEST(active_jobs - 1, 0),
      updated_at = NOW()
    WHERE id = NEW.contractor_id;
    
    -- Set contractor back to available if no active jobs
    UPDATE delivery_contractors
    SET status = 'available'
    WHERE id = NEW.contractor_id AND active_jobs = 0;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_contractor_stats
  AFTER UPDATE ON delivery_jobs
  FOR EACH ROW
  WHEN (NEW.status IS DISTINCT FROM OLD.status)
  EXECUTE FUNCTION update_contractor_stats();

-- Function to log tracking events on job status changes
CREATE OR REPLACE FUNCTION log_job_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO delivery_tracking_events (
      job_id,
      contractor_id,
      event_type,
      status,
      notes
    ) VALUES (
      NEW.id,
      NEW.contractor_id,
      'status_update',
      NEW.status,
      'Status changed from ' || COALESCE(OLD.status, 'null') || ' to ' || NEW.status
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_log_job_status_change
  AFTER UPDATE ON delivery_jobs
  FOR EACH ROW
  EXECUTE FUNCTION log_job_status_change();

-- Function to update contractor rating
CREATE OR REPLACE FUNCTION update_contractor_rating()
RETURNS TRIGGER AS $$
DECLARE
  new_avg_rating DECIMAL(3,2);
BEGIN
  SELECT AVG(rating)::DECIMAL(3,2)
  INTO new_avg_rating
  FROM delivery_contractor_ratings
  WHERE contractor_id = NEW.contractor_id;
  
  UPDATE delivery_contractors
  SET 
    rating = new_avg_rating,
    updated_at = NOW()
  WHERE id = NEW.contractor_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_contractor_rating
  AFTER INSERT ON delivery_contractor_ratings
  FOR EACH ROW
  EXECUTE FUNCTION update_contractor_rating();

-- Function to update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_contractors_updated_at
  BEFORE UPDATE ON delivery_contractors
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_jobs_updated_at
  BEFORE UPDATE ON delivery_jobs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_zones_updated_at
  BEFORE UPDATE ON delivery_zones
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- VIEWS FOR ANALYTICS
-- ============================================

-- Real-time analytics view
CREATE OR REPLACE VIEW delivery_analytics_realtime AS
SELECT 
  j.store_id,
  COUNT(*) FILTER (WHERE j.status = 'delivered') as completed_today,
  COUNT(*) FILTER (WHERE j.status IN ('pending', 'assigned', 'accepted', 'pickup_started', 'picked_up', 'in_transit', 'arrived')) as active_jobs,
  COUNT(*) FILTER (WHERE j.status = 'failed') as failed_today,
  COUNT(*) FILTER (WHERE j.status = 'cancelled') as cancelled_today,
  SUM(j.delivery_fee) FILTER (WHERE j.status = 'delivered') as revenue_today,
  AVG(EXTRACT(EPOCH FROM (j.delivered_at - j.created_at))/60) FILTER (WHERE j.status = 'delivered') as avg_delivery_time_minutes,
  SUM(j.distance_km) FILTER (WHERE j.status = 'delivered') as total_distance_today,
  COUNT(DISTINCT j.contractor_id) FILTER (WHERE j.status IN ('assigned', 'accepted', 'pickup_started', 'picked_up', 'in_transit', 'arrived')) as active_contractors
FROM delivery_jobs j
WHERE DATE(j.created_at) = CURRENT_DATE
GROUP BY j.store_id;

-- Contractor performance view
CREATE OR REPLACE VIEW contractor_performance AS
SELECT 
  c.id,
  c.store_id,
  c.name,
  c.type,
  c.rating,
  c.completed_jobs,
  c.active_jobs,
  c.status,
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
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Enable RLS
ALTER TABLE delivery_contractors ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_tracking_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_analytics_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_contractor_ratings ENABLE ROW LEVEL SECURITY;

-- Contractors policies
CREATE POLICY "Store owners can manage their contractors"
  ON delivery_contractors
  FOR ALL
  USING (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));

-- Jobs policies
CREATE POLICY "Store owners can manage their delivery jobs"
  ON delivery_jobs
  FOR ALL
  USING (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));

-- Tracking events policies
CREATE POLICY "Store owners can view tracking for their jobs"
  ON delivery_tracking_events
  FOR SELECT
  USING (job_id IN (SELECT id FROM delivery_jobs WHERE store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())));

-- Zones policies
CREATE POLICY "Store owners can manage their delivery zones"
  ON delivery_zones
  FOR ALL
  USING (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));

-- Analytics policies
CREATE POLICY "Store owners can view their analytics"
  ON delivery_analytics_snapshots
  FOR ALL
  USING (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));

-- Ratings policies
CREATE POLICY "Store owners can manage ratings for their contractors"
  ON delivery_contractor_ratings
  FOR ALL
  USING (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));
