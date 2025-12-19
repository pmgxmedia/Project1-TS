-- Add delivery columns to orders table
-- Run this in Supabase SQL Editor

ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS delivery_status TEXT,
ADD COLUMN IF NOT EXISTS delivery_contractor_name TEXT,
ADD COLUMN IF NOT EXISTS delivery_contractor_phone TEXT,
ADD COLUMN IF NOT EXISTS delivery_contractor_type TEXT,
ADD COLUMN IF NOT EXISTS delivery_pickup_address TEXT,
ADD COLUMN IF NOT EXISTS delivery_distance_km NUMERIC(10,2),
ADD COLUMN IF NOT EXISTS delivery_estimated_time INTEGER,
ADD COLUMN IF NOT EXISTS delivery_fee NUMERIC(10,2),
ADD COLUMN IF NOT EXISTS delivery_notes TEXT,
ADD COLUMN IF NOT EXISTS delivery_current_location JSONB,
ADD COLUMN IF NOT EXISTS delivery_assigned_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS delivery_picked_up_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS delivery_completed_at TIMESTAMPTZ;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_orders_delivery_status ON orders(delivery_status);

-- Verify columns were added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'orders' 
  AND column_name LIKE 'delivery%'
ORDER BY ordinal_position;
