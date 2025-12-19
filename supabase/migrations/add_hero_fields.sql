-- Add hero fields to stores table
ALTER TABLE stores ADD COLUMN IF NOT EXISTS hero_image text;
ALTER TABLE stores ADD COLUMN IF NOT EXISTS hero_title text;
ALTER TABLE stores ADD COLUMN IF NOT EXISTS hero_subtitle text;
