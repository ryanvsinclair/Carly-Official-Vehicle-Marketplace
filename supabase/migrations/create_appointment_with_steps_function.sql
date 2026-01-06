CREATE OR REPLACE FUNCTION create_appointment_with_steps(
  p_consumer_profile_id UUID,
  p_dealer_profile_id UUID,
  p_dealer_id UUID,
  p_listing_id UUID
)
RETURNS UUID AS $$
DECLARE
  v_appointment_id UUID;
  v_steps TEXT[] := ARRAY['booked', 'test_drive', 'numbers', 'finance', 'buy', 'delivery'];
  v_step TEXT;
BEGIN
  IF p_consumer_profile_id = p_dealer_profile_id THEN
    RAISE EXCEPTION 'Consumer and dealer profiles must be different';
  END IF;

  IF EXISTS (SELECT 1 FROM dealers WHERE inbox_profile_id = p_consumer_profile_id) THEN
    RAISE EXCEPTION 'Dealers cannot create appointments as consumers';
  END IF;

  INSERT INTO appointments (
    consumer_profile_id,
    dealer_profile_id,
    dealer_id,
    listing_id
  ) VALUES (
    p_consumer_profile_id,
    p_dealer_profile_id,
    p_dealer_id,
    p_listing_id
  ) RETURNING id INTO v_appointment_id;

  FOREACH v_step IN ARRAY v_steps
  LOOP
    INSERT INTO appointment_steps (appointment_id, step)
    VALUES (v_appointment_id, v_step);
  END LOOP;

  RETURN v_appointment_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
