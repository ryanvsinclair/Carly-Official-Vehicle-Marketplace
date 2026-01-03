-- Create storage buckets for vehicle documents

-- Create vehicle-images bucket (public)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'vehicle-images',
  'vehicle-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic']
)
ON CONFLICT (id) DO NOTHING;

-- Create documents bucket (private)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documents',
  'documents',
  false,
  10485760,
  ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for vehicle-images bucket
DROP POLICY IF EXISTS "Users can upload images for their listings" ON storage.objects;
CREATE POLICY "Users can upload images for their listings"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'vehicle-images' AND
  (storage.foldername(name))[1]::text IN (
    SELECT id::text FROM listings WHERE user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Public can view vehicle images" ON storage.objects;
CREATE POLICY "Public can view vehicle images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'vehicle-images');

DROP POLICY IF EXISTS "Users can delete images for their listings" ON storage.objects;
CREATE POLICY "Users can delete images for their listings"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'vehicle-images' AND
  (storage.foldername(name))[1]::text IN (
    SELECT id::text FROM listings WHERE user_id = auth.uid()
  )
);

-- Storage policies for documents bucket
DROP POLICY IF EXISTS "Users can upload documents for their listings" ON storage.objects;
CREATE POLICY "Users can upload documents for their listings"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'documents' AND
  (storage.foldername(name))[1] = 'listings' AND
  EXISTS (
    SELECT 1 FROM listings
    WHERE listings.id::text = (storage.foldername(name))[2]
    AND listings.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Users can view documents for their listings" ON storage.objects;
CREATE POLICY "Users can view documents for their listings"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'documents' AND
  EXISTS (
    SELECT 1 FROM listings
    WHERE listings.id::text = (storage.foldername(name))[2]
    AND listings.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Users can delete documents for their listings" ON storage.objects;
CREATE POLICY "Users can delete documents for their listings"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'documents' AND
  EXISTS (
    SELECT 1 FROM listings
    WHERE listings.id::text = (storage.foldername(name))[2]
    AND listings.user_id = auth.uid()
  )
);
