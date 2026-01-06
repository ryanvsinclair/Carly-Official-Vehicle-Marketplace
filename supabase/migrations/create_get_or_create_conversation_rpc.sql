CREATE OR REPLACE FUNCTION get_or_create_conversation(
  p_buyer_profile_id uuid,
  p_seller_profile_id uuid,
  p_listing_id uuid DEFAULT NULL,
  p_dealer_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_conversation_id uuid;
BEGIN
  IF p_buyer_profile_id = p_seller_profile_id THEN
    RAISE EXCEPTION 'Cannot create conversation with yourself';
  END IF;

  IF auth.uid() != p_buyer_profile_id AND auth.uid() != p_seller_profile_id THEN
    RAISE EXCEPTION 'Not authorized to create this conversation';
  END IF;

  INSERT INTO conversations (
    buyer_profile_id,
    seller_profile_id,
    listing_id,
    dealer_id
  ) VALUES (
    p_buyer_profile_id,
    p_seller_profile_id,
    p_listing_id,
    p_dealer_id
  )
  ON CONFLICT (buyer_profile_id, seller_profile_id, listing_id)
  DO UPDATE SET updated_at = now()
  RETURNING id INTO v_conversation_id;

  RETURN v_conversation_id;
END;
$$;

COMMENT ON FUNCTION get_or_create_conversation IS 'Atomically gets existing conversation or creates new one. Prevents duplicates and handles race conditions.';
