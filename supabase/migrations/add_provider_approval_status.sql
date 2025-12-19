-- Add approval status for service provider registrations
-- This allows admins to review and approve new provider registrations

-- Add approval_status column to service_providers
ALTER TABLE service_providers 
ADD COLUMN IF NOT EXISTS approval_status VARCHAR(50) DEFAULT 'pending';

-- Update existing providers to be 'approved' (backward compatibility)
UPDATE service_providers 
SET approval_status = 'approved' 
WHERE approval_status IS NULL OR approval_status = 'pending';

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_service_providers_approval_status ON service_providers(approval_status);

-- Add comment for documentation
COMMENT ON COLUMN service_providers.approval_status IS 'Provider registration approval status: pending, approved, rejected';
