CREATE OR REPLACE FUNCTION handle_step_confirmation()
RETURNS TRIGGER AS $$
DECLARE
  v_step_order TEXT[] := ARRAY['booked', 'test_drive', 'numbers', 'finance', 'buy', 'delivery'];
  v_current_index INT;
  v_next_step TEXT;
BEGIN
  IF NEW.consumer_confirmed_at IS NOT NULL AND NEW.dealer_confirmed_at IS NOT NULL AND NEW.completed_at IS NULL THEN
    NEW.completed_at = now();
    
    v_current_index = array_position(v_step_order, NEW.step);
    
    IF NEW.step = 'delivery' THEN
      UPDATE appointments
      SET status = 'completed', current_step = 'delivery'
      WHERE id = NEW.appointment_id;
    ELSIF v_current_index < array_length(v_step_order, 1) THEN
      v_next_step = v_step_order[v_current_index + 1];
      
      UPDATE appointments
      SET current_step = v_next_step
      WHERE id = NEW.appointment_id;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER appointment_step_confirmation
BEFORE UPDATE ON appointment_steps
FOR EACH ROW
EXECUTE FUNCTION handle_step_confirmation();
