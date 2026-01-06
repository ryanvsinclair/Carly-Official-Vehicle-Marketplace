CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consumer_profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  dealer_profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  dealer_id UUID NOT NULL REFERENCES dealers(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES listings(id) ON DELETE SET NULL,
  current_step TEXT NOT NULL DEFAULT 'booked',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT different_profiles CHECK (consumer_profile_id != dealer_profile_id)
);

CREATE TABLE appointment_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  step TEXT NOT NULL CHECK (step IN ('booked', 'test_drive', 'numbers', 'finance', 'buy', 'delivery')),
  consumer_confirmed_at TIMESTAMPTZ,
  dealer_confirmed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(appointment_id, step)
);

CREATE INDEX idx_appointments_consumer ON appointments(consumer_profile_id);
CREATE INDEX idx_appointments_dealer ON appointments(dealer_profile_id);
CREATE INDEX idx_appointments_status ON appointments(status);
CREATE INDEX idx_appointment_steps_appointment ON appointment_steps(appointment_id);

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER appointments_updated_at
BEFORE UPDATE ON appointments
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointment_steps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Consumers can create appointments"
ON appointments FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = consumer_profile_id
  AND NOT EXISTS (
    SELECT 1 FROM dealers
    WHERE dealers.inbox_profile_id = consumer_profile_id
  )
);

CREATE POLICY "Users can view their appointments"
ON appointments FOR SELECT
TO authenticated
USING (
  auth.uid() = consumer_profile_id
  OR auth.uid() = dealer_profile_id
);

CREATE POLICY "Users can view their appointment steps"
ON appointment_steps FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM appointments
    WHERE appointments.id = appointment_steps.appointment_id
    AND (appointments.consumer_profile_id = auth.uid() OR appointments.dealer_profile_id = auth.uid())
  )
);

CREATE POLICY "Consumers can update their confirmations"
ON appointment_steps FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM appointments
    WHERE appointments.id = appointment_steps.appointment_id
    AND appointments.consumer_profile_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM appointments
    WHERE appointments.id = appointment_steps.appointment_id
    AND appointments.consumer_profile_id = auth.uid()
  )
);

CREATE POLICY "Dealers can update their confirmations"
ON appointment_steps FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM appointments
    WHERE appointments.id = appointment_steps.appointment_id
    AND appointments.dealer_profile_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM appointments
    WHERE appointments.id = appointment_steps.appointment_id
    AND appointments.dealer_profile_id = auth.uid()
  )
);

CREATE POLICY "System can insert appointment steps"
ON appointment_steps FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM appointments
    WHERE appointments.id = appointment_steps.appointment_id
    AND (appointments.consumer_profile_id = auth.uid() OR appointments.dealer_profile_id = auth.uid())
  )
);
