-- Fix RLS Policies for Academic Years
-- This script adds missing INSERT, UPDATE, DELETE policies for academic_years table

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Users can view their university academic years" ON academic_years;
DROP POLICY IF EXISTS "Admins can manage academic years" ON academic_years;

-- Academic Years: Users can view their university's academic years
CREATE POLICY "Users can view their university academic years"
    ON academic_years FOR SELECT
    USING (
        university_id IN (
            SELECT university_id FROM users WHERE id = auth.uid()
        )
    );

-- Academic Years: Admins can insert/update/delete their university's academic years
CREATE POLICY "Admins can manage academic years"
    ON academic_years FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
            AND university_id = academic_years.university_id
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
            AND university_id = academic_years.university_id
        )
    );

-- Academic Periods: Drop and recreate policies
DROP POLICY IF EXISTS "Users can view their university academic periods" ON academic_periods;
DROP POLICY IF EXISTS "Admins can manage academic periods" ON academic_periods;

-- Academic Periods: Users can view periods for their university's academic years
CREATE POLICY "Users can view their university academic periods"
    ON academic_periods FOR SELECT
    USING (
        academic_year_id IN (
            SELECT id FROM academic_years 
            WHERE university_id IN (
                SELECT university_id FROM users WHERE id = auth.uid()
            )
        )
    );

-- Academic Periods: Admins can manage periods
CREATE POLICY "Admins can manage academic periods"
    ON academic_periods FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM users u
            JOIN academic_years ay ON ay.id = academic_periods.academic_year_id
            WHERE u.id = auth.uid() 
            AND u.role = 'admin'
            AND u.university_id = ay.university_id
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM users u
            JOIN academic_years ay ON ay.id = academic_periods.academic_year_id
            WHERE u.id = auth.uid() 
            AND u.role = 'admin'
            AND u.university_id = ay.university_id
        )
    );

