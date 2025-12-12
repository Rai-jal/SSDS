-- Fix Existing Department Head Users
-- This script helps fix department head users that might be missing profiles or departments

-- Step 1: Check for department head users without profiles in users table
-- (Users that exist in Supabase Auth but not in users table)
-- Note: You'll need to manually create these profiles via Admin Dashboard

-- Step 2: Update department head users that are missing departments
-- Replace 'Computer Science' with the actual department name
UPDATE users 
SET department = 'Computer Science'  -- Change this to the actual department
WHERE role = 'department_head' 
  AND (department IS NULL OR department = '');

-- Step 3: Verify department head users have proper setup
SELECT 
  id,
  email,
  first_name,
  last_name,
  role,
  department,
  department_id,
  is_active,
  created_at
FROM users
WHERE role = 'department_head'
ORDER BY created_at DESC;

-- Step 4: If you need to assign a department_id (if using departments table)
-- First, find or create the department:
-- INSERT INTO departments (university_id, name, code, head_id)
-- VALUES (
--   'YOUR_UNIVERSITY_ID',
--   'Computer Science',
--   'CS',
--   'DEPARTMENT_HEAD_USER_ID'
-- )
-- ON CONFLICT (university_id, name) DO UPDATE SET head_id = EXCLUDED.head_id;

-- Then update the user:
-- UPDATE users 
-- SET department_id = (SELECT id FROM departments WHERE name = 'Computer Science' LIMIT 1)
-- WHERE role = 'department_head' AND email = 'depthead@cu.sl';

