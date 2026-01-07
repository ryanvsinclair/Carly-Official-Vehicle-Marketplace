CREATE TABLE IF NOT EXISTS listing_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  viewer_fingerprint text,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_listing_views_listing_id ON listing_views(listing_id);
CREATE INDEX IF NOT EXISTS idx_listing_views_fingerprint_listing ON listing_views(viewer_fingerprint, listing_id, created_at);
CREATE INDEX IF NOT EXISTS idx_listing_views_user_listing ON listing_views(user_id, listing_id, created_at) WHERE user_id IS NOT NULL;

ALTER TABLE listings 
  ADD COLUMN IF NOT EXISTS views_count integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS saves_count integer DEFAULT 0 NOT NULL;

CREATE OR REPLACE FUNCTION record_listing_view(
  p_listing_id uuid,
  p_viewer_fingerprint text,
  p_user_id uuid DEFAULT NULL,
  p_hours_window integer DEFAULT 24
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_existing_view timestamptz;
  v_threshold timestamptz;
BEGIN
  v_threshold := now() - (p_hours_window || ' hours')::interval;
  
  IF p_user_id IS NOT NULL THEN
    SELECT created_at INTO v_existing_view
    FROM listing_views
    WHERE listing_id = p_listing_id
      AND user_id = p_user_id
      AND created_at > v_threshold
    LIMIT 1;
  ELSE
    SELECT created_at INTO v_existing_view
    FROM listing_views
    WHERE listing_id = p_listing_id
      AND viewer_fingerprint = p_viewer_fingerprint
      AND created_at > v_threshold
    LIMIT 1;
  END IF;
  
  IF v_existing_view IS NOT NULL THEN
    RETURN false;
  END IF;
  
  INSERT INTO listing_views (listing_id, viewer_fingerprint, user_id)
  VALUES (p_listing_id, p_viewer_fingerprint, p_user_id);
  
  UPDATE listings
  SET views_count = views_count + 1
  WHERE id = p_listing_id;
  
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION increment_saves_count()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE listings
  SET saves_count = saves_count + 1
  WHERE id = NEW.listing_id;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION decrement_saves_count()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE listings
  SET saves_count = GREATEST(0, saves_count - 1)
  WHERE id = OLD.listing_id;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trigger_increment_saves ON saved_vehicles;
CREATE TRIGGER trigger_increment_saves
AFTER INSERT ON saved_vehicles
FOR EACH ROW
EXECUTE FUNCTION increment_saves_count();

DROP TRIGGER IF EXISTS trigger_decrement_saves ON saved_vehicles;
CREATE TRIGGER trigger_decrement_saves
AFTER DELETE ON saved_vehicles
FOR EACH ROW
EXECUTE FUNCTION decrement_saves_count();
