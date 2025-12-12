-- Fix RLS Policies for A+ Creation
-- This script fixes the Row Level Security policies that are blocking user creation

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view their own profile" ON users;
DROP POLICY IF EXISTS "Users can update their own profile" ON users;
DROP POLICY IF EXISTS "Admins can view all users" ON users;
DROP POLICY IF EXISTS "Admins can update all users" ON users;
DROP POLICY IF EXISTS "Allow user creation during signup" ON users;
DROP POLICY IF EXISTS "Allow authenticated users to view profiles" ON users;

-- Create proper RLS policies for the users table

-- 1. Allow users to view their own profile
CREATE POLICY "Users can view their own profile" ON users
    FOR SELECT USING (auth.uid() = id);

-- 2. Allow users to update their own profile
CREATE POLICY "Users can update their own profile" ON users
    FOR UPDATE USING (auth.uid() = id);

-- 3. Create a security definer function to check admin role (prevents infinite recursion)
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

GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon;

-- 3. Allow admins to view all users (using function to avoid recursion)
CREATE POLICY "Admins can view all users" ON users
    FOR SELECT USING (public.is_admin());

-- 4. Allow admins to update all users (using function to avoid recursion)
CREATE POLICY "Admins can update all users" ON users
    FOR UPDATE USING (public.is_admin());

-- 5. Allow user creation during signup (this is the critical one)
CREATE POLICY "Allow user creation during signup" ON users
    FOR INSERT WITH CHECK (true);

-- 6. Allow authenticated users to view basic profile info
CREATE POLICY "Allow authenticated users to view profiles" ON users
    FOR SELECT USING (auth.role() = 'authenticated');

-- Enable RLS on users table
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Grant permissions to anon users for signup
GRANT USAGE ON SCHEMA public TO anon;
GRANT INSERT ON users TO anon;
GRANT SELECT ON universities TO anon;

-- Insert default university if it doesn't exist
INSERT INTO universities (id, name, domain, settings)
VALUES (
    '550e8400-e29b-41d4-a716-446655440001',
    'Central University',
    'central.edu.sl',
    '{"theme": "default", "features": ["ai_assistant", "document_upload", "meetings"]}'
)
ON CONFLICT (id) DO NOTHING;
