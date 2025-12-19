-- Create delivery_contractors table
-- Run this in Supabase SQL Editor

CREATE TABLE IF NOT EXISTS delivery_contractors (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  vehicle_type TEXT NOT NULL CHECK (vehicle_type IN ('bike', 'motorcycle', 'car', 'van', 'truck')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'suspended')),
  rating NUMERIC(3,2) DEFAULT 0.00,
  completed_jobs INTEGER DEFAULT 0,
  active_jobs INTEGER DEFAULT 0,
  avatar TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index
CREATE INDEX IF NOT EXISTS idx_contractors_status ON delivery_contractors(status);
CREATE INDEX IF NOT EXISTS idx_contractors_email ON delivery_contractors(email);

-- Enable RLS
ALTER TABLE delivery_contractors ENABLE ROW LEVEL SECURITY;

-- Create policy for authenticated users
CREATE POLICY "Allow all for authenticated users" ON delivery_contractors
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Verify table was created
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'delivery_contractors'
ORDER BY ordinal_position;
