-- Enforce that all listings from consumers must have condition = 'used'
-- This prevents client-side bypasses at creation time only

-- Create or replace function to enforce consumer condition on INSERT only
CREATE OR REPLACE FUNCTION enforce_consumer_condition()
RETURNS TRIGGER AS $$
BEGIN
  -- Only enforce on INSERT operations
  IF TG_OP = 'INSERT' THEN
    IF NEW.condition IS NULL THEN
      NEW.condition := 'used';
    END IF;
    
    IF NEW.condition != 'used' THEN
      NEW.condition := 'used';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS enforce_consumer_condition_trigger ON listings;

CREATE TRIGGER enforce_consumer_condition_trigger
  BEFORE INSERT ON listings
  FOR EACH ROW
  EXECUTE FUNCTION enforce_consumer_condition();
