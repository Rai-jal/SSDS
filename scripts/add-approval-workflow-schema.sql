-- Add Approval Workflow Schema
-- This script adds support for the supervision workflow: Proposal → Supervisor → HOD → Chapters → Final → Defence

-- Step 1: Add approval columns to documents table
DO $$ 
BEGIN
  -- Add supervisor_approved column if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'documents' AND column_name = 'supervisor_approved'
  ) THEN
    ALTER TABLE documents ADD COLUMN supervisor_approved BOOLEAN DEFAULT false;
  END IF;

  -- Add supervisor_approved_at column if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'documents' AND column_name = 'supervisor_approved_at'
  ) THEN
    ALTER TABLE documents ADD COLUMN supervisor_approved_at TIMESTAMP WITH TIME ZONE;
  END IF;

  -- Add supervisor_comments column if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'documents' AND column_name = 'supervisor_comments'
  ) THEN
    ALTER TABLE documents ADD COLUMN supervisor_comments TEXT;
  END IF;

  -- Add hod_approved column if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'documents' AND column_name = 'hod_approved'
  ) THEN
    ALTER TABLE documents ADD COLUMN hod_approved BOOLEAN;
  END IF;

  -- Add hod_approved_at column if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'documents' AND column_name = 'hod_approved_at'
  ) THEN
    ALTER TABLE documents ADD COLUMN hod_approved_at TIMESTAMP WITH TIME ZONE;
  END IF;

  -- Add hod_comments column if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'documents' AND column_name = 'hod_comments'
  ) THEN
    ALTER TABLE documents ADD COLUMN hod_comments TEXT;
  END IF;
END $$;

-- Step 2: Create defences table
CREATE TABLE IF NOT EXISTS defences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    scheduled_date TIMESTAMP WITH TIME ZONE NOT NULL,
    venue VARCHAR(255),
    status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled', 'postponed')),
    scheduled_by UUID REFERENCES users(id) ON DELETE SET NULL,
    notes TEXT,
    result VARCHAR(20) CHECK (result IN ('passed', 'failed', 'conditional', 'pending')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(project_id)
);

-- Step 3: Create defence_panel_members table
CREATE TABLE IF NOT EXISTS defence_panel_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    defence_id UUID REFERENCES defences(id) ON DELETE CASCADE NOT NULL,
    panel_member_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    role VARCHAR(50) DEFAULT 'panel_member' CHECK (role IN ('chair', 'panel_member', 'external_examiner')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(defence_id, panel_member_id)
);

-- Step 4: Update projects table to support defence status
DO $$ 
BEGIN
  -- Update status check constraint to include defence_scheduled
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'projects_status_check'
  ) THEN
    ALTER TABLE projects DROP CONSTRAINT projects_status_check;
  END IF;
  
  ALTER TABLE projects 
  ADD CONSTRAINT projects_status_check 
  CHECK (status IN ('active', 'completed', 'suspended', 'defence_scheduled', 'defence_completed'));
END $$;

-- Step 5: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_documents_supervisor_approved ON documents(supervisor_approved) WHERE supervisor_approved = true;
CREATE INDEX IF NOT EXISTS idx_documents_hod_approved ON documents(hod_approved) WHERE hod_approved IS NULL;
CREATE INDEX IF NOT EXISTS idx_defences_project_id ON defences(project_id);
CREATE INDEX IF NOT EXISTS idx_defences_scheduled_date ON defences(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_defence_panel_members_defence_id ON defence_panel_members(defence_id);
CREATE INDEX IF NOT EXISTS idx_defence_panel_members_member_id ON defence_panel_members(panel_member_id);

-- Step 6: Enable RLS on new tables
ALTER TABLE defences ENABLE ROW LEVEL SECURITY;
ALTER TABLE defence_panel_members ENABLE ROW LEVEL SECURITY;

-- Step 7: Create RLS policies for defences
-- Drop existing policies if they exist, then create new ones
DO $$ 
BEGIN
    -- Drop policies if they exist
    DROP POLICY IF EXISTS "Department heads can view defences in their department" ON defences;
    DROP POLICY IF EXISTS "Department heads can manage defences in their department" ON defences;
    DROP POLICY IF EXISTS "Students can view their own defences" ON defences;
    DROP POLICY IF EXISTS "Supervisors can view defences for their students" ON defences;
END $$;

-- Department heads can view defences in their department
CREATE POLICY "Department heads can view defences in their department" ON defences
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM users dept_head
            JOIN projects p ON p.id = defences.project_id
            JOIN users student ON student.id = p.student_id
            WHERE dept_head.id = auth.uid()
            AND dept_head.role = 'department_head'
            AND dept_head.department IS NOT NULL
            AND student.department IS NOT NULL
            AND dept_head.department = student.department
        )
        OR EXISTS (
            SELECT 1 FROM users
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Department heads can create/update defences in their department
CREATE POLICY "Department heads can manage defences in their department" ON defences
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM users dept_head
            JOIN projects p ON p.id = defences.project_id
            JOIN users student ON student.id = p.student_id
            WHERE dept_head.id = auth.uid()
            AND dept_head.role = 'department_head'
            AND dept_head.department IS NOT NULL
            AND student.department IS NOT NULL
            AND dept_head.department = student.department
        )
        OR EXISTS (
            SELECT 1 FROM users
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Students can view their own defences
CREATE POLICY "Students can view their own defences" ON defences
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM projects p
            WHERE p.id = defences.project_id
            AND p.student_id = auth.uid()
        )
    );

-- Supervisors can view defences for their students
CREATE POLICY "Supervisors can view defences for their students" ON defences
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM projects p
            WHERE p.id = defences.project_id
            AND p.supervisor_id = auth.uid()
        )
    );

-- Step 8: Create RLS policies for defence_panel_members
-- Drop existing policy if it exists
DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Users can view panel members for accessible defences" ON defence_panel_members;
END $$;

CREATE POLICY "Users can view panel members for accessible defences" ON defence_panel_members
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM defences d
            WHERE d.id = defence_panel_members.defence_id
            AND (
                -- Same policies as defences table
                EXISTS (
                    SELECT 1 FROM users dept_head
                    JOIN projects p ON p.id = d.project_id
                    JOIN users student ON student.id = p.student_id
                    WHERE dept_head.id = auth.uid()
                    AND dept_head.role = 'department_head'
                    AND dept_head.department IS NOT NULL
                    AND student.department IS NOT NULL
                    AND dept_head.department = student.department
                )
                OR EXISTS (
                    SELECT 1 FROM users
                    WHERE id = auth.uid() AND role = 'admin'
                )
                OR EXISTS (
                    SELECT 1 FROM projects p
                    WHERE p.id = d.project_id
                    AND p.student_id = auth.uid()
                )
                OR EXISTS (
                    SELECT 1 FROM projects p
                    WHERE p.id = d.project_id
                    AND p.supervisor_id = auth.uid()
                )
            )
        )
    );

-- Step 9: Create updated_at trigger for defences
CREATE OR REPLACE FUNCTION update_defences_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_defences_updated_at
    BEFORE UPDATE ON defences
    FOR EACH ROW
    EXECUTE FUNCTION update_defences_updated_at();

-- Step 10: Add comments
COMMENT ON COLUMN documents.supervisor_approved IS 'Whether the supervisor has approved this document';
COMMENT ON COLUMN documents.hod_approved IS 'Whether the department head has approved this document (null = pending, true = approved, false = rejected)';
COMMENT ON TABLE defences IS 'Scheduled dissertation defences';
COMMENT ON TABLE defence_panel_members IS 'Panel members for dissertation defences';

