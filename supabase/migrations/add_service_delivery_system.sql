-- Service Delivery System Migration
-- Creates tables for delivery service providers and delivery requests

-- Service Providers Table
CREATE TABLE IF NOT EXISTS service_providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(50) NOT NULL,
  password VARCHAR(255) NOT NULL,
  company_name VARCHAR(255),
  license_number VARCHAR(100),
  vehicle_type VARCHAR(100),
  service_area TEXT[], -- Array of areas they service
  rating DECIMAL(3,2) DEFAULT 0.00,
  total_deliveries INTEGER DEFAULT 0,
  status VARCHAR(50) DEFAULT 'active', -- active, inactive, suspended
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Delivery Requests Table
CREATE TABLE IF NOT EXISTS delivery_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_number VARCHAR(50) UNIQUE NOT NULL,
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  provider_id UUID REFERENCES service_providers(id) ON DELETE SET NULL,
  
  -- Customer & Delivery Info
  customer_name VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(50) NOT NULL,
  pickup_address TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  delivery_notes TEXT,
  
  -- Package Info
  package_description TEXT,
  package_weight DECIMAL(10,2),
  package_value DECIMAL(10,2),
  
  -- Pricing
  estimated_cost DECIMAL(10,2),
  final_cost DECIMAL(10,2),
  
  -- Status Management
  status VARCHAR(50) DEFAULT 'pending', -- pending, accepted, rejected, in_transit, delivered, cancelled, failed
  priority VARCHAR(20) DEFAULT 'normal', -- low, normal, high, urgent
  
  -- Timestamps
  requested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  accepted_at TIMESTAMP WITH TIME ZONE,
  rejected_at TIMESTAMP WITH TIME ZONE,
  picked_up_at TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE,
  
  -- Additional Info
  rejection_reason TEXT,
  provider_notes TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Delivery Status History Table
CREATE TABLE IF NOT EXISTS delivery_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES delivery_requests(id) ON DELETE CASCADE,
  status VARCHAR(50) NOT NULL,
  notes TEXT,
  location TEXT,
  updated_by VARCHAR(50), -- 'store', 'provider', 'system'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Provider Ratings Table
CREATE TABLE IF NOT EXISTS provider_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL REFERENCES service_providers(id) ON DELETE CASCADE,
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  request_id UUID REFERENCES delivery_requests(id) ON DELETE SET NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(store_id, request_id)
);

-- Indexes for Performance
CREATE INDEX IF NOT EXISTS idx_delivery_requests_store ON delivery_requests(store_id);
CREATE INDEX IF NOT EXISTS idx_delivery_requests_provider ON delivery_requests(provider_id);
CREATE INDEX IF NOT EXISTS idx_delivery_requests_status ON delivery_requests(status);
CREATE INDEX IF NOT EXISTS idx_delivery_requests_created ON delivery_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_service_providers_email ON service_providers(email);
CREATE INDEX IF NOT EXISTS idx_service_providers_status ON service_providers(status);
CREATE INDEX IF NOT EXISTS idx_status_history_request ON delivery_status_history(request_id, created_at DESC);

-- Function to auto-generate request numbers
CREATE OR REPLACE FUNCTION generate_request_number()
RETURNS TEXT AS $$
DECLARE
  new_number TEXT;
  max_num INTEGER;
BEGIN
  SELECT COALESCE(MAX(CAST(SUBSTRING(request_number FROM 'DR-(\d+)') AS INTEGER)), 0) + 1
  INTO max_num
  FROM delivery_requests
  WHERE request_number LIKE 'DR-%' || TO_CHAR(NOW(), 'YYYYMMDD') || '%';
  
  new_number := 'DR-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(max_num::TEXT, 4, '0');
  RETURN new_number;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-generate request number
CREATE OR REPLACE FUNCTION set_request_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.request_number IS NULL OR NEW.request_number = '' THEN
    NEW.request_number := generate_request_number();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_set_request_number
BEFORE INSERT ON delivery_requests
FOR EACH ROW
EXECUTE FUNCTION set_request_number();

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_service_providers_updated_at
BEFORE UPDATE ON service_providers
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_update_delivery_requests_updated_at
BEFORE UPDATE ON delivery_requests
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Trigger to log status changes
CREATE OR REPLACE FUNCTION log_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO delivery_status_history (request_id, status, notes, updated_by)
    VALUES (NEW.id, NEW.status, NEW.provider_notes, 'provider');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_log_status_change
AFTER UPDATE ON delivery_requests
FOR EACH ROW
EXECUTE FUNCTION log_status_change();

-- Function to update provider statistics
CREATE OR REPLACE FUNCTION update_provider_stats()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'delivered' AND (OLD.status IS NULL OR OLD.status != 'delivered') THEN
    UPDATE service_providers
    SET total_deliveries = total_deliveries + 1,
        rating = (
          SELECT COALESCE(AVG(rating), 0)
          FROM provider_ratings
          WHERE provider_id = NEW.provider_id
        )
    WHERE id = NEW.provider_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_provider_stats
AFTER UPDATE ON delivery_requests
FOR EACH ROW
WHEN (NEW.provider_id IS NOT NULL)
EXECUTE FUNCTION update_provider_stats();

-- Insert sample service providers
INSERT INTO service_providers (name, email, phone, password, company_name, vehicle_type, service_area, status)
VALUES 
  ('Express Delivery Co.', 'contact@expressdelivery.com', '+1234567890', '$2b$10$YourHashedPasswordHere1', 'Express Delivery Co.', 'Van', ARRAY['Downtown', 'Midtown', 'Uptown'], 'active'),
  ('Swift Logistics', 'info@swiftlogistics.com', '+1234567891', '$2b$10$YourHashedPasswordHere2', 'Swift Logistics Ltd.', 'Truck', ARRAY['Downtown', 'Suburbs', 'Industrial'], 'active'),
  ('QuickShip Services', 'hello@quickship.com', '+1234567892', '$2b$10$YourHashedPasswordHere3', 'QuickShip Inc.', 'Motorcycle', ARRAY['Downtown', 'City Center'], 'active')
ON CONFLICT (email) DO NOTHING;

-- Comments
COMMENT ON TABLE service_providers IS 'Registered delivery service providers';
COMMENT ON TABLE delivery_requests IS 'Delivery requests from stores to service providers';
COMMENT ON TABLE delivery_status_history IS 'History log of all status changes for delivery requests';
COMMENT ON TABLE provider_ratings IS 'Store ratings for service providers';
