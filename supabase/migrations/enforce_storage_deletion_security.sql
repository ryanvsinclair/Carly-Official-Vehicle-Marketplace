DROP POLICY IF EXISTS "Users can delete images for their listings" ON storage.objects;

CREATE POLICY "Only service role can delete vehicle images"
ON storage.objects FOR DELETE
TO service_role
USING (bucket_id = 'vehicle-images');

DROP POLICY IF EXISTS "Users can delete documents for their listings" ON storage.objects;

CREATE POLICY "Only service role can delete documents"
ON storage.objects FOR DELETE
TO service_role
USING (bucket_id = 'documents');
