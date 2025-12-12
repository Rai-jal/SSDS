-- Quick Fix: Update users table role constraint to include department_head
-- Run this in Supabase SQL Editor if you're getting the "users_role_check" constraint error

-- Step 1: Drop the existing constraint
ALTER TABLE users 
  DROP CONSTRAINT IF EXISTS users_role_check;

-- Step 2: Add the new constraint with department_head included
ALTER TABLE users 
  ADD CONSTRAINT users_role_check 
  CHECK (role IN ('admin', 'supervisor', 'student', 'department_head'));

-- Verify the constraint was updated
SELECT 
  conname AS constraint_name,
  pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conname = 'users_role_check';

