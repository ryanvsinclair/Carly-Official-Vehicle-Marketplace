-- MASTER DATABASE SCHEMA
-- This file contains all SQL commands to recreate the entire database structure
-- Last Updated: 2024
-- Run this file to recreate all tables, functions, triggers, and policies

-- ============================================================================
-- PROFILES TABLE
-- ============================================================================
-- Stores user profile information linked to auth.users
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  name TEXT,
  phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- LISTINGS TABLE
-- ============================================================================
-- Stores vehicle listings with VIN-decoded information
CREATE TABLE IF NOT EXISTS listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  vin TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  status TEXT DEFAULT 'staged' CHECK (status IN ('staged', 'published', 'sold', 'archived')),
  year TEXT,
  make TEXT,
  model TEXT,
  trim TEXT,
  transmission TEXT,
  drivetrain TEXT,
  fuel_type TEXT NOT NULL DEFAULT 'gas' CHECK (fuel_type IN ('gas', 'electric', 'hybrid')),
  mileage INTEGER,
  price DECIMAL(10, 2) DEFAULT 0,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to automatically create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, phone)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'name',
    NEW.raw_user_meta_data->>'phone'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Trigger to automatically create profile on user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================================================
-- Add RLS policies here as they are created

-- Example policy structure (currently disabled):
-- ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
-- 
-- DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
-- CREATE POLICY "Users can view their own profile" 
--   ON profiles FOR SELECT 
--   USING (auth.uid() = id);
-- 
-- DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
-- CREATE POLICY "Users can update their own profile" 
--   ON profiles FOR UPDATE 
--   USING (auth.uid() = id);
