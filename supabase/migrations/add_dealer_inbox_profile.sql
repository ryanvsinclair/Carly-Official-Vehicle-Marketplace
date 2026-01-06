ALTER TABLE dealers ADD COLUMN IF NOT EXISTS inbox_profile_id uuid REFERENCES profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_dealers_inbox_profile ON dealers(inbox_profile_id);

COMMENT ON COLUMN dealers.inbox_profile_id IS 'Profile that receives all messages for this dealer. Dealers cannot communicate directly - only profiles can.';
