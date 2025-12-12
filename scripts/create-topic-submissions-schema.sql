-- Create Topic Submissions Schema
-- This script creates the topic_submissions table for the dissertation workflow

-- Step 1: Create topic_submissions table
CREATE TABLE IF NOT EXISTS topic_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    topic_title TEXT NOT NULL,
    topic_description TEXT,
    research_questions TEXT[],
    methodology_summary TEXT,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'revision_requested')),
    hod_approved BOOLEAN DEFAULT false,
    hod_approved_at TIMESTAMP WITH TIME ZONE,
    hod_comments TEXT,
    approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(student_id) -- One active topic per student
);

-- Step 2: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_topic_submissions_student_id ON topic_submissions(student_id);
CREATE INDEX IF NOT EXISTS idx_topic_submissions_status ON topic_submissions(status);
CREATE INDEX IF NOT EXISTS idx_topic_submissions_hod_approved ON topic_submissions(hod_approved) WHERE hod_approved = false;

-- Step 3: Add topic_id to projects table (if not exists)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'projects' AND column_name = 'topic_id'
  ) THEN
    ALTER TABLE projects ADD COLUMN topic_id UUID REFERENCES topic_submissions(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_projects_topic_id ON projects(topic_id);
  END IF;
END $$;

-- Step 4: Enable RLS
ALTER TABLE topic_submissions ENABLE ROW LEVEL SECURITY;

-- Step 5: Create RLS Policies

-- Students can view and create their own topics
CREATE POLICY "Students can view own topics"
    ON topic_submissions FOR SELECT
    USING (
        student_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM users
            WHERE id = auth.uid() AND role IN ('admin', 'department_head', 'supervisor')
        )
    );

CREATE POLICY "Students can create own topics"
    ON topic_submissions FOR INSERT
    WITH CHECK (student_id = auth.uid());

CREATE POLICY "Students can update own topics"
    ON topic_submissions FOR UPDATE
    USING (student_id = auth.uid() AND status = 'pending')
    WITH CHECK (student_id = auth.uid());

-- Department heads can view topics in their department
CREATE POLICY "Department heads can view department topics"
    ON topic_submissions FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM users hod
            JOIN users student ON student.id = topic_submissions.student_id
            WHERE hod.id = auth.uid()
            AND hod.role = 'department_head'
            AND hod.department IS NOT NULL
            AND student.department IS NOT NULL
            AND hod.department = student.department
        )
        OR EXISTS (
            SELECT 1 FROM users
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Department heads can approve/reject topics
CREATE POLICY "Department heads can update department topics"
    ON topic_submissions FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM users hod
            JOIN users student ON student.id = topic_submissions.student_id
            WHERE hod.id = auth.uid()
            AND hod.role = 'department_head'
            AND hod.department IS NOT NULL
            AND student.department IS NOT NULL
            AND hod.department = student.department
        )
        OR EXISTS (
            SELECT 1 FROM users
            WHERE id = auth.uid() AND role = 'admin'
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM users hod
            JOIN users student ON student.id = topic_submissions.student_id
            WHERE hod.id = auth.uid()
            AND hod.role = 'department_head'
            AND hod.department IS NOT NULL
            AND student.department IS NOT NULL
            AND hod.department = student.department
        )
        OR EXISTS (
            SELECT 1 FROM users
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Supervisors can view topics for their assigned students
CREATE POLICY "Supervisors can view assigned student topics"
    ON topic_submissions FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM supervisor_assignments
            WHERE student_id = topic_submissions.student_id
            AND supervisor_id = auth.uid()
            AND status = 'assigned'
        )
        OR EXISTS (
            SELECT 1 FROM users
            WHERE id = auth.uid() AND role IN ('admin', 'department_head')
        )
    );

-- Admins can do everything
CREATE POLICY "Admins can manage all topics"
    ON topic_submissions FOR ALL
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

-- Step 6: Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_topic_submissions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 7: Create trigger for updated_at
DROP TRIGGER IF EXISTS trigger_update_topic_submissions_updated_at ON topic_submissions;
CREATE TRIGGER trigger_update_topic_submissions_updated_at
    BEFORE UPDATE ON topic_submissions
    FOR EACH ROW
    EXECUTE FUNCTION update_topic_submissions_updated_at();

