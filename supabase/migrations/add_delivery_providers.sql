-- Delivery Service Providers Table
CREATE TABLE IF NOT EXISTS delivery_providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  business_name VARCHAR(255) NOT NULL,
  business_address TEXT,
  service_area TEXT, -- JSON array of areas they serve
  base_fee DECIMAL(10,2) DEFAULT 5.00,
  per_km_rate DECIMAL(10,2) DEFAULT 1.50,
  min_order_value DECIMAL(10,2) DEFAULT 0.00,
  rating DECIMAL(3,2) DEFAULT 0.00,
  total_deliveries INTEGER DEFAULT 0,
  status VARCHAR(50) DEFAULT 'active', -- active, inactive, suspended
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
  
  -- Request details
  pickup_address TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  customer_name VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(50) NOT NULL,
  package_description TEXT,
  package_weight DECIMAL(10,2),
  delivery_instructions TEXT,
  
  -- Pricing
  estimated_fee DECIMAL(10,2),
  final_fee DECIMAL(10,2),
  distance_km DECIMAL(10,2),
  
  -- Status workflow: pending -> accepted/rejected -> picked_up -> in_transit -> delivered
  status VARCHAR(50) DEFAULT 'pending', -- pending, accepted, rejected, picked_up, in_transit, delivered, cancelled
  priority VARCHAR(20) DEFAULT 'normal', -- low, normal, high, urgent
  
  -- Timestamps
  requested_at TIMESTAMP DEFAULT NOW(),
  accepted_at TIMESTAMP,
  rejected_at TIMESTAMP,
  picked_up_at TIMESTAMP,
  delivered_at TIMESTAMP,
  cancelled_at TIMESTAMP,
  
  -- Provider response
  rejection_reason TEXT,
  provider_notes TEXT,
  
  -- Tracking
  current_location JSONB, -- {lat, lng, timestamp}
  tracking_updates JSONB[], -- array of location updates
  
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
  created_by VARCHAR(50), -- 'store' or 'provider'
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
