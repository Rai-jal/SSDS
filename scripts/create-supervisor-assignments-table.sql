-- Quick Fix: Create supervisor_assignments table
-- Run this if you're getting "failed to fetch" when assigning students

-- Step 1: Create supervisor_assignments table
CREATE TABLE IF NOT EXISTS supervisor_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    supervisor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    department_id UUID REFERENCES departments(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES users(id) ON DELETE SET NULL,
    status VARCHAR(20) DEFAULT 'assigned' CHECK (status IN ('assigned', 'pending', 'rejected', 'revoked')),
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(student_id)
);

-- Step 2: Create indexes
CREATE INDEX IF NOT EXISTS idx_supervisor_assignments_student_id ON supervisor_assignments(student_id);
CREATE INDEX IF NOT EXISTS idx_supervisor_assignments_supervisor_id ON supervisor_assignments(supervisor_id);
CREATE INDEX IF NOT EXISTS idx_supervisor_assignments_department_id ON supervisor_assignments(department_id);

-- Step 3: Enable RLS
ALTER TABLE supervisor_assignments ENABLE ROW LEVEL SECURITY;

-- Step 4: Create RLS policies
-- Department heads can view assignments in their department
CREATE POLICY IF NOT EXISTS "Department heads can view assignments in their department" ON supervisor_assignments
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM users u
            WHERE u.id = auth.uid()
            AND u.role = 'department_head'
            AND (
                (supervisor_assignments.department_id IS NOT NULL AND u.department_id = supervisor_assignments.department_id)
                OR (supervisor_assignments.department_id IS NULL AND u.department = (
                    SELECT department FROM users WHERE id = supervisor_assignments.student_id
                ))
            )
        )
        OR EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
        OR student_id = auth.uid()
        OR supervisor_id = auth.uid()
    );

-- Department heads can create assignments
CREATE POLICY IF NOT EXISTS "Department heads can create assignments" ON supervisor_assignments
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM users u
            WHERE u.id = auth.uid()
            AND u.role = 'department_head'
        )
        OR EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- Department heads can update assignments
CREATE POLICY IF NOT EXISTS "Department heads can update assignments" ON supervisor_assignments
    FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM users u
            WHERE u.id = auth.uid()
            AND u.role = 'department_head'
        )
        OR EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- Step 5: Add updated_at trigger
CREATE TRIGGER IF NOT EXISTS update_supervisor_assignments_updated_at 
  BEFORE UPDATE ON supervisor_assignments 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Step 6: Grant permissions
GRANT ALL ON supervisor_assignments TO authenticated;

-- Step 7: Verify table was created
SELECT table_name, column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'supervisor_assignments'
ORDER BY ordinal_position;

