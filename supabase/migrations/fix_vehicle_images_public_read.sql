DROP POLICY IF EXISTS "Users can view images for their listings" ON vehicle_images;

CREATE POLICY "Anyone can view vehicle images"
ON vehicle_images FOR SELECT
TO public
USING (true);

DROP POLICY IF EXISTS "Users can insert images for their listings" ON vehicle_images;

CREATE POLICY "Authenticated users can insert images for their listings"
ON vehicle_images FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM listings
    WHERE listings.id = vehicle_images.listing_id
    AND listings.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Users can delete images for their listings" ON vehicle_images;

CREATE POLICY "Users can delete images for their listings"
ON vehicle_images FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM listings
    WHERE listings.id = vehicle_images.listing_id
    AND listings.user_id = auth.uid()
  )
);

COMMENT ON POLICY "Anyone can view vehicle images" ON vehicle_images IS 'Public visibility required for marketplace browsing - images are already in public storage bucket';
