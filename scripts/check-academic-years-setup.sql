-- Check Academic Years Setup
-- Run this to diagnose issues with academic years functionality

-- Check if academic_years table exists
SELECT 
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'academic_years')
        THEN '✓ academic_years table exists'
        ELSE '✗ academic_years table does NOT exist - Run university-features-schema.sql'
    END as table_status;

-- Check if academic_periods table exists
SELECT 
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'academic_periods')
        THEN '✓ academic_periods table exists'
        ELSE '✗ academic_periods table does NOT exist - Run university-features-schema.sql'
    END as table_status;

-- Check RLS status
SELECT 
    tablename,
    CASE 
        WHEN rowsecurity THEN '✓ RLS enabled'
        ELSE '✗ RLS NOT enabled'
    END as rls_status
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('academic_years', 'academic_periods');

-- Check existing policies for academic_years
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
WHERE tablename = 'academic_years';

-- Check existing policies for academic_periods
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
WHERE tablename = 'academic_periods';

-- Check if you have any academic years
SELECT 
    COUNT(*) as total_academic_years,
    COUNT(*) FILTER (WHERE is_active = true) as active_years
FROM academic_years;

