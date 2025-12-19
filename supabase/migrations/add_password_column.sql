-- Add password column to stores table for authentication
ALTER TABLE stores ADD COLUMN IF NOT EXISTS password text;

-- Add index on email for faster login queries
CREATE INDEX IF NOT EXISTS idx_stores_email ON stores(email);

-- Add index on slug for faster login queries
CREATE INDEX IF NOT EXISTS idx_stores_slug ON stores(slug);
