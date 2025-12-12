-- Diagnostic Script: Check User Status
-- Run this in Supabase SQL Editor to diagnose "Unauthorized" errors

-- Replace 'YOUR_EMAIL@example.com' with the actual email of the user having issues

-- Step 1: Check if user exists in users table
SELECT 
  id,
  email,
  role,
  department,
  department_id,
  is_active,
  created_at,
  updated_at
FROM users
WHERE email = 'YOUR_EMAIL@example.com';  -- Replace with actual email

-- Step 2: Check all users with department_head role
SELECT 
  id,
  email,
  first_name,
  last_name,
  role,
  department,
  is_active
FROM users
WHERE role = 'department_head'
ORDER BY created_at DESC;

-- Step 3: Check if user exists in Supabase Auth (requires admin access)
-- Note: This query might not work depending on your Supabase setup
-- You can check this in Supabase Dashboard → Authentication → Users

-- Step 4: Verify role constraint allows department_head
SELECT 
  conname AS constraint_name,
  pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conname = 'users_role_check';

-- Expected output should show:
-- CHECK (role IN ('admin', 'supervisor', 'student', 'department_head'))

-- Step 5: Check RLS policies on users table
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'users'
ORDER BY policyname;

-- Step 6: Test if you can read your own profile (replace USER_ID)
-- SELECT * FROM users WHERE id = 'USER_ID_HERE';

