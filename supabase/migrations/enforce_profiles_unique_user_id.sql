-- profiles.id IS auth.users.id (foreign key constraint)
-- No user_id column exists - profiles are already 1:1 with auth users
-- This constraint is already enforced by the PRIMARY KEY definition

COMMENT ON TABLE profiles IS 'One profile per auth user. profiles.id = auth.users.id enforced by FK constraint.';

