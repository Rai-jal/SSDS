-- Fix Infinite Recursion in RLS Policy for Users Table
-- The error "infinite recursion detected in policy for relation 'users'" happens when
-- a policy tries to query the same table it's protecting, creating a loop.

-- SOLUTION: Use a security definer function or check auth.jwt() instead of querying users table

-- Step 1: Drop the problematic policy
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

-- Step 3: Create policies using the function (no recursion!)
CREATE POLICY "Admins can view all users" ON users
    FOR SELECT
    USING (public.is_admin());

-- Step 4: Allow users to view their own profile
CREATE POLICY "Users can view their own profile" ON users
    FOR SELECT
    USING (auth.uid() = id);

-- Step 5: Ensure RLS is enabled
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Step 6: Grant execute permission on the function
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon;

-- Verify the fix
-- This should work without recursion:
-- SELECT id, email, role FROM users;

