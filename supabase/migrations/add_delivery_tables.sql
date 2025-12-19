-- Delivery Hub Database Schema for Supabase

-- Contractors table
CREATE TABLE IF NOT EXISTS contractors (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name text NOT NULL,
  email text UNIQUE,
  phone text,
  vehicle_type text NOT NULL CHECK (vehicle_type IN ('bike', 'motorcycle', 'car', 'van', 'walking')),
  radius_km numeric(5,2) DEFAULT 10.0,
  live_location jsonb, -- { lat: number, lng: number, timestamp: string }
  availability_status text DEFAULT 'offline' CHECK (availability_status IN ('online', 'offline', 'busy')),
  rating numeric(3,2) DEFAULT 5.0,
  total_deliveries int DEFAULT 0,
  successful_deliveries int DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Delivery jobs table
CREATE TABLE IF NOT EXISTS delivery_jobs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id uuid REFERENCES stores(id) ON DELETE CASCADE,
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  pickup_address text NOT NULL,
  pickup_location jsonb, -- { lat: number, lng: number }
  dropoff_address text NOT NULL,
  dropoff_location jsonb, -- { lat: number, lng: number }
  package_type text,
  package_description text,
  package_weight numeric(8,2), -- in kg
  distance_km numeric(8,2),
  quoted_fee numeric(10,2) NOT NULL,
  pricing_model text DEFAULT 'platform' CHECK (pricing_model IN ('platform', 'custom')),
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'assigned', 'accepted', 'picked-up', 'in-transit', 'delivered', 'cancelled')),
  delivery_instructions text,
  assigned_contractor_id uuid REFERENCES contractors(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  accepted_at timestamptz,
  picked_up_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  cancellation_reason text
);

-- Delivery job offers table (for matching jobs to contractors)
CREATE TABLE IF NOT EXISTS delivery_job_offers (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  job_id uuid REFERENCES delivery_jobs(id) ON DELETE CASCADE,
  contractor_id uuid REFERENCES contractors(id) ON DELETE CASCADE,
  status text DEFAULT 'sent' CHECK (status IN ('sent', 'accepted', 'rejected', 'expired')),
  offer_amount numeric(10,2), -- Can be different from quoted_fee for negotiations
  expires_at timestamptz,
  created_at timestamptz DEFAULT now(),
  responded_at timestamptz,
  UNIQUE(job_id, contractor_id)
);

-- Delivery tracking table (for live location updates during delivery)
CREATE TABLE IF NOT EXISTS delivery_tracking (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  job_id uuid REFERENCES delivery_jobs(id) ON DELETE CASCADE,
  contractor_id uuid REFERENCES contractors(id) ON DELETE CASCADE,
  contractor_location jsonb NOT NULL, -- { lat: number, lng: number, accuracy: number }
  status text, -- Current delivery status at this checkpoint
  notes text, -- Optional notes like "Traffic delay", "Package picked up", etc.
  timestamp timestamptz DEFAULT now()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_contractors_availability ON contractors(availability_status);
CREATE INDEX IF NOT EXISTS idx_contractors_location ON contractors USING GIN(live_location);
CREATE INDEX IF NOT EXISTS idx_delivery_jobs_store ON delivery_jobs(store_id);
CREATE INDEX IF NOT EXISTS idx_delivery_jobs_status ON delivery_jobs(status);
CREATE INDEX IF NOT EXISTS idx_delivery_jobs_contractor ON delivery_jobs(assigned_contractor_id);
CREATE INDEX IF NOT EXISTS idx_delivery_jobs_created ON delivery_jobs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_job_offers_job ON delivery_job_offers(job_id);
CREATE INDEX IF NOT EXISTS idx_job_offers_contractor ON delivery_job_offers(contractor_id);
CREATE INDEX IF NOT EXISTS idx_job_offers_status ON delivery_job_offers(status);
CREATE INDEX IF NOT EXISTS idx_tracking_job ON delivery_tracking(job_id);
CREATE INDEX IF NOT EXISTS idx_tracking_timestamp ON delivery_tracking(timestamp DESC);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_contractors_updated_at BEFORE UPDATE ON contractors
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_delivery_jobs_updated_at BEFORE UPDATE ON delivery_jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to auto-expire job offers after 5 minutes
CREATE OR REPLACE FUNCTION expire_old_job_offers()
RETURNS void AS $$
BEGIN
  UPDATE delivery_job_offers
  SET status = 'expired'
  WHERE status = 'sent'
    AND expires_at < now();
END;
$$ LANGUAGE plpgsql;

-- Function to calculate distance between two points (Haversine formula)
CREATE OR REPLACE FUNCTION calculate_distance(
  lat1 numeric,
  lon1 numeric,
  lat2 numeric,
  lon2 numeric
)
RETURNS numeric AS $$
DECLARE
  r numeric := 6371; -- Earth's radius in km
  dlat numeric;
  dlon numeric;
  a numeric;
  c numeric;
BEGIN
  dlat := radians(lat2 - lat1);
  dlon := radians(lon2 - lon1);
  
  a := sin(dlat/2) * sin(dlat/2) +
       cos(radians(lat1)) * cos(radians(lat2)) *
       sin(dlon/2) * sin(dlon/2);
  
  c := 2 * atan2(sqrt(a), sqrt(1-a));
  
  RETURN r * c;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to find nearby available contractors
CREATE OR REPLACE FUNCTION find_nearby_contractors(
  job_lat numeric,
  job_lon numeric,
  max_distance_km numeric DEFAULT 20
)
RETURNS TABLE (
  contractor_id uuid,
  contractor_name text,
  vehicle_type text,
  rating numeric,
  distance_km numeric
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.id,
    c.full_name,
    c.vehicle_type,
    c.rating,
    calculate_distance(
      job_lat,
      job_lon,
      (c.live_location->>'lat')::numeric,
      (c.live_location->>'lng')::numeric
    ) as distance_km
  FROM contractors c
  WHERE c.availability_status = 'online'
    AND c.live_location IS NOT NULL
    AND calculate_distance(
      job_lat,
      job_lon,
      (c.live_location->>'lat')::numeric,
      (c.live_location->>'lng')::numeric
    ) <= LEAST(c.radius_km, max_distance_km)
  ORDER BY distance_km ASC;
END;
$$ LANGUAGE plpgsql;

-- Comments for documentation
COMMENT ON TABLE contractors IS 'Registered delivery contractors (riders, drivers, couriers)';
COMMENT ON TABLE delivery_jobs IS 'Delivery requests created by store owners';
COMMENT ON TABLE delivery_job_offers IS 'Job offers sent to contractors for acceptance';
COMMENT ON TABLE delivery_tracking IS 'Real-time location tracking during deliveries';

COMMENT ON COLUMN contractors.live_location IS 'Current GPS coordinates updated by contractor mobile app';
COMMENT ON COLUMN contractors.radius_km IS 'Maximum distance contractor willing to travel for deliveries';
COMMENT ON COLUMN delivery_jobs.pricing_model IS 'Whether using platform auto-pricing or custom store pricing';
COMMENT ON COLUMN delivery_job_offers.expires_at IS 'Offer automatically expires if not accepted by this time';
