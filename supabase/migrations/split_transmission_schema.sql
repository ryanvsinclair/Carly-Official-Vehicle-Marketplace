-- Split transmission into normalized type + full description
-- Part 1: Add transmission_description column

ALTER TABLE listings
ADD COLUMN transmission_description TEXT;

-- Part 2: Normalize existing transmission values
-- Migrate existing data to normalized format

UPDATE listings
SET transmission = 'cvt'
WHERE transmission IS NOT NULL 
  AND (
    LOWER(transmission) LIKE '%cvt%' 
    OR LOWER(transmission) LIKE '%continuously variable%'
  );

UPDATE listings
SET transmission = 'manual'
WHERE transmission IS NOT NULL 
  AND transmission != 'cvt'
  AND (
    LOWER(transmission) IN ('manual', 'mt', 'm/t')
    OR LOWER(transmission) LIKE '%manual%'
  );

UPDATE listings
SET transmission = 'automatic'
WHERE transmission IS NOT NULL 
  AND transmission NOT IN ('cvt', 'manual')
  AND (
    LOWER(transmission) IN ('automatic', 'auto', 'at', 'a/t')
    OR LOWER(transmission) LIKE '%automatic%'
    OR LOWER(transmission) LIKE '%auto%'
    OR LOWER(transmission) ~ '\d-speed'
  );

-- Part 3: Handle any remaining NULL or invalid values
-- Set default to 'automatic' for consumer safety

UPDATE listings
SET transmission = 'automatic'
WHERE transmission IS NULL 
  OR transmission NOT IN ('automatic', 'manual', 'cvt');

-- Part 4: Enforce constraints

ALTER TABLE listings
ALTER COLUMN transmission SET NOT NULL;

ALTER TABLE listings
ADD CONSTRAINT transmission_valid_values 
  CHECK (transmission IN ('automatic', 'manual', 'cvt'));
