-- CRITICAL MIGRATION: Finalize 'published' status model
-- This migration completes the transition from 'active' to 'published'
-- and ensures database integrity

-- Step 1: Update any remaining 'active' records to 'published'
UPDATE listings SET status = 'published' WHERE status = 'active';

-- Step 2: Drop and recreate CHECK constraint with correct values
ALTER TABLE listings DROP CONSTRAINT IF EXISTS listings_status_check;
ALTER TABLE listings ADD CONSTRAINT listings_status_check 
  CHECK (status IN ('staged', 'published', 'sold', 'archived'));

-- Step 3: Update RLS policies to use 'published' instead of 'active'
DROP POLICY IF EXISTS "Public can view active listings" ON listings;
DROP POLICY IF EXISTS "Public can view published listings" ON listings;

CREATE POLICY "Public can view published listings"
  ON listings FOR SELECT
  TO public
  USING (status = 'published');
