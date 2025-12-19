-- ============================================
-- ADD DELIVERY TRACKING TO EXISTING ORDERS TABLE
-- Copy and paste into Supabase SQL Editor
-- ============================================

-- Add delivery-related columns to existing orders table
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS delivery_status TEXT DEFAULT 'not_started' 
  CHECK (delivery_status IN ('not_started', 'assigned', 'picked_up', 'in_transit', 'arrived', 'delivered', 'failed')),
ADD COLUMN IF NOT EXISTS delivery_contractor_name TEXT,
ADD COLUMN IF NOT EXISTS delivery_contractor_phone TEXT,
ADD COLUMN IF NOT EXISTS delivery_contractor_type TEXT DEFAULT 'bike'
  CHECK (delivery_contractor_type IN ('bike', 'motorcycle', 'car', 'van', 'truck', 'foot')),
ADD COLUMN IF NOT EXISTS delivery_pickup_address TEXT,
ADD COLUMN IF NOT EXISTS delivery_distance_km DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS delivery_estimated_time INTEGER,
ADD COLUMN IF NOT EXISTS delivery_fee DECIMAL(10,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS delivery_notes TEXT,
ADD COLUMN IF NOT EXISTS delivery_current_location JSONB,
ADD COLUMN IF NOT EXISTS delivery_assigned_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS delivery_picked_up_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS delivery_completed_at TIMESTAMP WITH TIME ZONE;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_orders_delivery_status ON orders(delivery_status);
CREATE INDEX IF NOT EXISTS idx_orders_store_delivery ON orders(store_id, delivery_status);

-- Verification: Show the updated structure
SELECT 
  column_name, 
  data_type, 
  column_default,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'orders' 
  AND column_name LIKE 'delivery_%'
ORDER BY ordinal_position;
