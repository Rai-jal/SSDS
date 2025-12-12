-- Fix the users table to work with Supabase Auth
-- Run this in your Supabase SQL Editor

-- Make password_hash optional
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;

-- Add a comment explaining the change
COMMENT ON COLUMN users.password_hash IS 'Optional - Supabase Auth handles password hashing';

-- Check if there are any existing users without password_hash and update them
-- This is safe since Supabase Auth handles authentication
UPDATE users SET password_hash = NULL WHERE password_hash = '';

-- Verify the table structure
SELECT column_name, is_nullable, data_type 
FROM information_schema.columns 
WHERE table_name = 'users' AND column_name = 'password_hash'; 