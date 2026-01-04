-- Split drivetrain into normalized type + full description
-- Part 1: Add drivetrain_description column

ALTER TABLE listings
ADD COLUMN drivetrain_description TEXT;

-- Part 2: Normalize existing drivetrain values
-- Migrate existing data to normalized format
-- Priority order: 4wd -> awd -> fwd -> rwd

UPDATE listings
SET drivetrain = '4wd'
WHERE drivetrain IS NOT NULL 
  AND (
    LOWER(drivetrain) LIKE '%4wd%' 
    OR LOWER(drivetrain) LIKE '%4-wheel%'
    OR LOWER(drivetrain) LIKE '%4x4%'
  );

UPDATE listings
SET drivetrain = 'awd'
WHERE drivetrain IS NOT NULL 
  AND drivetrain != '4wd'
  AND (
    LOWER(drivetrain) LIKE '%awd%'
    OR LOWER(drivetrain) LIKE '%all-wheel%'
    OR LOWER(drivetrain) LIKE '%all wheel%'
  );

UPDATE listings
SET drivetrain = 'fwd'
WHERE drivetrain IS NOT NULL 
  AND drivetrain NOT IN ('4wd', 'awd')
  AND (
    LOWER(drivetrain) LIKE '%fwd%'
    OR LOWER(drivetrain) LIKE '%front-wheel%'
    OR LOWER(drivetrain) LIKE '%front wheel%'
  );

UPDATE listings
SET drivetrain = 'rwd'
WHERE drivetrain IS NOT NULL 
  AND drivetrain NOT IN ('4wd', 'awd', 'fwd')
  AND (
    LOWER(drivetrain) LIKE '%rwd%'
    OR LOWER(drivetrain) LIKE '%rear-wheel%'
    OR LOWER(drivetrain) LIKE '%rear wheel%'
  );

-- Part 3: Handle any remaining NULL or invalid values
-- Set default to 'fwd' for consumer safety

UPDATE listings
SET drivetrain = 'fwd'
WHERE drivetrain IS NULL 
  OR drivetrain NOT IN ('fwd', 'rwd', 'awd', '4wd');

-- Part 4: Enforce constraints

ALTER TABLE listings
ALTER COLUMN drivetrain SET NOT NULL;

ALTER TABLE listings
ADD CONSTRAINT drivetrain_valid_values 
  CHECK (drivetrain IN ('fwd', 'rwd', 'awd', '4wd'));
