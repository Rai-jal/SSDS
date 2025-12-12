-- Fix RLS Policies for Supervisor Assignments
-- This script ensures department heads can create and manage assignments

-- Enable RLS if not already enabled
ALTER TABLE supervisor_assignments ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Department heads can view department assignments" ON supervisor_assignments;
DROP POLICY IF EXISTS "Department heads can create assignments" ON supervisor_assignments;
DROP POLICY IF EXISTS "Department heads can update assignments" ON supervisor_assignments;
DROP POLICY IF EXISTS "Supervisors can view own assignments" ON supervisor_assignments;
DROP POLICY IF EXISTS "Students can view own assignments" ON supervisor_assignments;
DROP POLICY IF EXISTS "Admins can manage all assignments" ON supervisor_assignments;

-- Department heads can view assignments in their department
CREATE POLICY "Department heads can view department assignments"
    ON supervisor_assignments FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM users hod
            JOIN users student ON student.id = supervisor_assignments.student_id
            WHERE hod.id = auth.uid()
            AND hod.role = 'department_head'
            AND (
                (hod.department_id IS NOT NULL AND student.department_id = hod.department_id)
                OR (hod.department IS NOT NULL AND student.department = hod.department)
            )
        )
        OR EXISTS (
            SELECT 1 FROM users
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Department heads can create assignments in their department
CREATE POLICY "Department heads can create assignments"
    ON supervisor_assignments FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM users hod
            JOIN users student ON student.id = supervisor_assignments.student_id
            WHERE hod.id = auth.uid()
            AND hod.role = 'department_head'
            AND (
                (hod.department_id IS NOT NULL AND student.department_id = hod.department_id)
                OR (hod.department IS NOT NULL AND student.department = hod.department)
            )
        )
        OR EXISTS (
            SELECT 1 FROM users
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Department heads can update assignments in their department
CREATE POLICY "Department heads can update assignments"
    ON supervisor_assignments FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM users hod
            JOIN users student ON student.id = supervisor_assignments.student_id
            WHERE hod.id = auth.uid()
            AND hod.role = 'department_head'
            AND (
                (hod.department_id IS NOT NULL AND student.department_id = hod.department_id)
                OR (hod.department IS NOT NULL AND student.department = hod.department)
            )
        )
        OR EXISTS (
            SELECT 1 FROM users
            WHERE id = auth.uid() AND role = 'admin'
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM users hod
            JOIN users student ON student.id = supervisor_assignments.student_id
            WHERE hod.id = auth.uid()
            AND hod.role = 'department_head'
            AND (
                (hod.department_id IS NOT NULL AND student.department_id = hod.department_id)
                OR (hod.department IS NOT NULL AND student.department = hod.department)
            )
        )
        OR EXISTS (
            SELECT 1 FROM users
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Supervisors can view their own assignments
CREATE POLICY "Supervisors can view own assignments"
    ON supervisor_assignments FOR SELECT
    USING (
        supervisor_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM users
            WHERE id = auth.uid() AND role IN ('admin', 'department_head')
        )
    );

-- Students can view their own assignments
CREATE POLICY "Students can view own assignments"
    ON supervisor_assignments FOR SELECT
    USING (
        student_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM users
            WHERE id = auth.uid() AND role IN ('admin', 'department_head', 'supervisor')
        )
    );

-- Admins can manage all assignments
CREATE POLICY "Admins can manage all assignments"
    ON supervisor_assignments FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM users
            WHERE id = auth.uid() AND role = 'admin'
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM users
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

