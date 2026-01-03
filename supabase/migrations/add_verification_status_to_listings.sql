ALTER TABLE listings ADD COLUMN IF NOT EXISTS verification_status TEXT DEFAULT 'standard' CHECK (verification_status IN ('verified', 'standard'));
