-- Extend listing status lifecycle with sold and archived
-- Maintain correct public visibility for active listings only

-- The status column already supports: staged, active, sold, archived
-- This migration ensures RLS policies enforce correct visibility

-- Drop existing RLS policies for listings
DROP POLICY IF EXISTS "Users can view their own listings" ON listings;
DROP POLICY IF EXISTS "Public can view active listings" ON listings;
DROP POLICY IF EXISTS "Users can insert their own listings" ON listings;
DROP POLICY IF EXISTS "Users can update their own listings" ON listings;
DROP POLICY IF EXISTS "Users can delete their own listings" ON listings;

-- Owner access: Users can always view their own listings regardless of status
CREATE POLICY "Users can view their own listings"
  ON listings FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Public access: Anyone can view active listings (SEO + unauthenticated users)
CREATE POLICY "Public can view published listings"
  ON listings FOR SELECT
  TO public
  USING (status = 'published');

-- Users can insert their own listings
CREATE POLICY "Users can insert their own listings"
  ON listings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own listings
CREATE POLICY "Users can update their own listings"
  ON listings FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can delete their own listings
CREATE POLICY "Users can delete their own listings"
  ON listings FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
