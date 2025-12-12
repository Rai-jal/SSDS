-- Add Department Head Role and Related Tables
-- This script extends the existing schema without breaking changes

-- Step 1: Update users table to include department_head role
ALTER TABLE users 
  DROP CONSTRAINT IF EXISTS users_role_check;

ALTER TABLE users 
  ADD CONSTRAINT users_role_check 
  CHECK (role IN ('admin', 'supervisor', 'student', 'department_head'));

-- Step 2: Add department_id column to users table (if not exists)
-- Note: We'll use the existing 'department' VARCHAR field for now, but add department_id for proper relations
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'users' AND column_name = 'department_id'
  ) THEN
    ALTER TABLE users ADD COLUMN department_id UUID;
  END IF;
END $$;

-- Step 3: Create departments table
CREATE TABLE IF NOT EXISTS departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id UUID REFERENCES universities(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50),
    description TEXT,
    head_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(university_id, name)
);

-- Step 4: Create supervisor_assignments table
CREATE TABLE IF NOT EXISTS supervisor_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    supervisor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    department_id UUID REFERENCES departments(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES users(id) ON DELETE SET NULL, -- department_head who made the assignment
    status VARCHAR(20) DEFAULT 'assigned' CHECK (status IN ('assigned', 'pending', 'rejected', 'revoked')),
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(student_id) -- One active assignment per student
);

-- Step 5: Create progress_stages table for tracking student progress
CREATE TABLE IF NOT EXISTS progress_stages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    student_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    stage VARCHAR(50) NOT NULL CHECK (stage IN ('topic_approval', 'proposal', 'chapter_submission', 'final_review', 'completed')),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'rejected')),
    percentage INTEGER DEFAULT 0 CHECK (percentage >= 0 AND percentage <= 100),
    notes TEXT,
    completed_at TIMESTAMP WITH TIME ZONE,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(project_id, stage)
);

-- Step 6: Add foreign key constraint for department_id in users
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'users_department_id_fkey'
  ) THEN
    ALTER TABLE users 
    ADD CONSTRAINT users_department_id_fkey 
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Step 7: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_department_id ON users(department_id);
CREATE INDEX IF NOT EXISTS idx_departments_university_id ON departments(university_id);
CREATE INDEX IF NOT EXISTS idx_departments_head_id ON departments(head_id);
CREATE INDEX IF NOT EXISTS idx_supervisor_assignments_student_id ON supervisor_assignments(student_id);
CREATE INDEX IF NOT EXISTS idx_supervisor_assignments_supervisor_id ON supervisor_assignments(supervisor_id);
CREATE INDEX IF NOT EXISTS idx_supervisor_assignments_department_id ON supervisor_assignments(department_id);
CREATE INDEX IF NOT EXISTS idx_progress_stages_project_id ON progress_stages(project_id);
CREATE INDEX IF NOT EXISTS idx_progress_stages_student_id ON progress_stages(student_id);

-- Step 8: Add updated_at trigger for new tables
CREATE TRIGGER update_departments_updated_at 
  BEFORE UPDATE ON departments 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_supervisor_assignments_updated_at 
  BEFORE UPDATE ON supervisor_assignments 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Step 9: Enable RLS on new tables
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE supervisor_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress_stages ENABLE ROW LEVEL SECURITY;

-- Step 10: Create RLS policies for departments
-- Department heads can view their own department
CREATE POLICY "Department heads can view their department" ON departments
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'department_head'
            AND department_id = departments.id
        )
        OR EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- All authenticated users can view departments (for dropdowns, etc.)
CREATE POLICY "Authenticated users can view departments" ON departments
    FOR SELECT
    USING (auth.role() = 'authenticated');

-- Step 11: Create RLS policies for supervisor_assignments
-- Department heads can view assignments in their department
CREATE POLICY "Department heads can view assignments in their department" ON supervisor_assignments
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM users u
            JOIN departments d ON u.department_id = d.id
            WHERE u.id = auth.uid()
            AND u.role = 'department_head'
            AND supervisor_assignments.department_id = d.id
        )
        OR EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
        OR student_id = auth.uid()
        OR supervisor_id = auth.uid()
    );

-- Department heads can create assignments in their department
CREATE POLICY "Department heads can create assignments" ON supervisor_assignments
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM users u
            JOIN departments d ON u.department_id = d.id
            WHERE u.id = auth.uid()
            AND u.role = 'department_head'
            AND supervisor_assignments.department_id = d.id
        )
    );

-- Step 12: Create RLS policies for progress_stages
-- Department heads can view progress in their department
CREATE POLICY "Department heads can view progress in their department" ON progress_stages
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM users u
            JOIN departments d ON u.department_id = d.id
            JOIN projects p ON progress_stages.project_id = p.id
            JOIN users student ON p.student_id = student.id
            WHERE u.id = auth.uid()
            AND u.role = 'department_head'
            AND student.department_id = d.id
        )
        OR EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
        OR student_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM projects p
            WHERE p.id = progress_stages.project_id
            AND p.supervisor_id = auth.uid()
        )
    );

-- Grant permissions
GRANT ALL ON departments TO authenticated;
GRANT ALL ON supervisor_assignments TO authenticated;
GRANT ALL ON progress_stages TO authenticated;

