CREATE TABLE IF NOT EXISTS vehicle_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID REFERENCES listings(id) ON DELETE CASCADE NOT NULL,
  bucket TEXT NOT NULL DEFAULT 'vehicle-images',
  path TEXT NOT NULL,
  is_primary BOOLEAN DEFAULT FALSE,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vehicle_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID REFERENCES listings(id) ON DELETE CASCADE NOT NULL,
  document_type TEXT NOT NULL CHECK (document_type IN ('safety_inspection', 'carfax_link')),
  source TEXT NOT NULL DEFAULT 'seller_uploaded',
  bucket TEXT,
  path TEXT,
  url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vehicle_images_listing_id ON vehicle_images(listing_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_documents_listing_id ON vehicle_documents(listing_id);

ALTER TABLE listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicle_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicle_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own listings" ON listings;
CREATE POLICY "Users can view their own listings" 
  ON listings FOR SELECT 
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own listings" ON listings;
CREATE POLICY "Users can insert their own listings" 
  ON listings FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own listings" ON listings;
CREATE POLICY "Users can update their own listings" 
  ON listings FOR UPDATE 
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own listings" ON listings;
CREATE POLICY "Users can delete their own listings" 
  ON listings FOR DELETE 
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view images for their listings" ON vehicle_images;
CREATE POLICY "Users can view images for their listings" 
  ON vehicle_images FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM listings 
      WHERE listings.id = vehicle_images.listing_id 
      AND listings.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can insert images for their listings" ON vehicle_images;
CREATE POLICY "Users can insert images for their listings" 
  ON vehicle_images FOR INSERT 
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM listings 
      WHERE listings.id = listing_id 
      AND listings.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can delete images for their listings" ON vehicle_images;
CREATE POLICY "Users can delete images for their listings" 
  ON vehicle_images FOR DELETE 
  USING (
    EXISTS (
      SELECT 1 FROM listings 
      WHERE listings.id = vehicle_images.listing_id 
      AND listings.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can view documents for their listings" ON vehicle_documents;
CREATE POLICY "Users can view documents for their listings" 
  ON vehicle_documents FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM listings 
      WHERE listings.id = vehicle_documents.listing_id 
      AND listings.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can insert documents for their listings" ON vehicle_documents;
CREATE POLICY "Users can insert documents for their listings" 
  ON vehicle_documents FOR INSERT 
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM listings 
      WHERE listings.id = listing_id 
      AND listings.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can update documents for their listings" ON vehicle_documents;
CREATE POLICY "Users can update documents for their listings" 
  ON vehicle_documents FOR UPDATE 
  USING (
    EXISTS (
      SELECT 1 FROM listings 
      WHERE listings.id = vehicle_documents.listing_id 
      AND listings.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can delete documents for their listings" ON vehicle_documents;
CREATE POLICY "Users can delete documents for their listings" 
  ON vehicle_documents FOR DELETE 
  USING (
    EXISTS (
      SELECT 1 FROM listings 
      WHERE listings.id = vehicle_documents.listing_id 
      AND listings.user_id = auth.uid()
    )
  );
