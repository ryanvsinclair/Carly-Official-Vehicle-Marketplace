-- ============================================================================
-- FUEL TYPE CANONICALIZATION MIGRATION
-- ============================================================================
-- Adds fuel_type column with canonical values only: gas, electric, hybrid
-- Enforces correctness at INSERT time via CHECK constraint

-- Step 1: Add fuel_type column if it doesn't exist (default to 'gas')
ALTER TABLE listings 
ADD COLUMN IF NOT EXISTS fuel_type TEXT DEFAULT 'gas';

-- Step 2: Clean up existing data - normalize all non-canonical values to 'gas'
UPDATE listings 
SET fuel_type = 'gas'
WHERE fuel_type IS NULL 
   OR fuel_type NOT IN ('gas', 'electric', 'hybrid');

-- Step 3: Make fuel_type NOT NULL
ALTER TABLE listings 
ALTER COLUMN fuel_type SET NOT NULL;

-- Step 4: Add CHECK constraint to enforce only canonical values
ALTER TABLE listings 
DROP CONSTRAINT IF EXISTS listings_fuel_type_check;

ALTER TABLE listings 
ADD CONSTRAINT listings_fuel_type_check 
CHECK (fuel_type IN ('gas', 'electric', 'hybrid'));
