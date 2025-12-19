-- Add phone column to stores table
ALTER TABLE stores ADD COLUMN IF NOT EXISTS phone text;
