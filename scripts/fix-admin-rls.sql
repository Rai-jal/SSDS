-- Fix RLS Policies for Admin Access to Users Table
-- Run this in Supabase SQL Editor if you're getting 500 errors when fetching users
-- This fixes the "infinite recursion" error by using a security definer function

-- Step 1: Drop existing conflicting policies
DROP POLICY IF EXISTS "Admins can view all users" ON users;
DROP POLICY IF EXISTS "Users can view their own profile" ON users;
DROP POLICY IF EXISTS "Allow authenticated users to view profiles" ON users;

-- Step 2: Create a security definer function to check admin role
-- This function bypasses RLS, preventing infinite recursion
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM users 
    WHERE id = auth.uid() 
    AND role = 'admin'
  );
$$;

-- Step 3: Grant execute permission on the function
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon;

-- Step 4: Create a policy that allows admins to view all users
-- This uses the function instead of directly querying users table (no recursion!)
CREATE POLICY "Admins can view all users" ON users
    FOR SELECT
    USING (public.is_admin());

-- Step 3: Allow users to view their own profile
CREATE POLICY "Users can view their own profile" ON users
    FOR SELECT
    USING (auth.uid() = id);

-- Step 4: Ensure RLS is enabled
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Step 5: Verify your admin user has the correct role
-- Replace 'your-email@example.com' with your actual admin email
UPDATE users 
SET role = 'admin' 
WHERE email = 'your-email@example.com';

-- Step 6: Test the policy (optional - run this to verify)
-- SELECT id, email, role FROM users WHERE role = 'admin';
-- This should return your admin user if the policy is working

