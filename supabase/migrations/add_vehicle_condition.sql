ALTER TABLE listings
ADD COLUMN condition TEXT NOT NULL DEFAULT 'used';

ALTER TABLE listings
ADD CONSTRAINT listings_condition_check
CHECK (condition IN ('new', 'cpo', 'used'));
