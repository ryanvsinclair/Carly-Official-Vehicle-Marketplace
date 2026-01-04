-- Ensure path uniqueness and proper constraints on vehicle_images table
ALTER TABLE vehicle_images 
  ADD CONSTRAINT unique_vehicle_image_path UNIQUE (bucket, path);

-- Add check constraint to ensure path is not empty
ALTER TABLE vehicle_images 
  ADD CONSTRAINT path_not_empty CHECK (length(trim(path)) > 0);

-- Add comment documenting the invariant
COMMENT ON TABLE vehicle_images IS 
  'INVARIANT: Every row must have a corresponding file in Storage. 
   Deletion MUST go through the delete-car-photo edge function to maintain consistency.';
