-- University Features Schema
-- Academic Year Management, Submission Workflow, Committee Management, Grading System

-- ============================================
-- 1. ACADEMIC YEAR MANAGEMENT
-- ============================================

CREATE TABLE academic_years (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id UUID REFERENCES universities(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(100) NOT NULL, -- e.g., "2024/2025"
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_active BOOLEAN DEFAULT false,
    semester_type VARCHAR(20) DEFAULT 'annual' CHECK (semester_type IN ('annual', 'semester', 'trimester', 'quarter')),
    settings JSONB DEFAULT '{}', -- Additional settings like registration dates, etc.
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT valid_date_range CHECK (end_date > start_date)
);

-- Academic year periods (semesters/terms)
CREATE TABLE academic_periods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    academic_year_id UUID REFERENCES academic_years(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(100) NOT NULL, -- e.g., "Fall 2024", "Spring 2025"
    period_type VARCHAR(20) DEFAULT 'semester' CHECK (period_type IN ('semester', 'trimester', 'quarter', 'term')),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    registration_start DATE,
    registration_end DATE,
    is_active BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT valid_period_date_range CHECK (end_date > start_date)
);

-- ============================================
-- 2. SUBMISSION WORKFLOW
-- ============================================

CREATE TABLE submission_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id UUID REFERENCES universities(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(100) NOT NULL, -- e.g., "Proposal", "Chapter 1", "Final Draft", "Thesis Defense"
    description TEXT,
    required_documents JSONB DEFAULT '[]', -- Array of required document types
    max_file_size INTEGER DEFAULT 10485760, -- 10MB in bytes
    allowed_file_types TEXT[] DEFAULT ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    deadline_days INTEGER, -- Days from project start
    is_mandatory BOOLEAN DEFAULT true,
    workflow_stage VARCHAR(50), -- e.g., "proposal", "draft", "final", "defense"
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    submission_type_id UUID REFERENCES submission_types(id) ON DELETE RESTRICT NOT NULL,
    academic_year_id UUID REFERENCES academic_years(id) ON DELETE SET NULL,
    academic_period_id UUID REFERENCES academic_periods(id) ON DELETE SET NULL,
    submitted_by UUID REFERENCES users(id) ON DELETE SET NULL NOT NULL,
    title VARCHAR(500) NOT NULL,
    version VARCHAR(20) DEFAULT '1.0',
    status VARCHAR(50) DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'under-review', 'revision-required', 'approved', 'rejected', 'resubmitted')),
    submission_date TIMESTAMP WITH TIME ZONE,
    deadline_date DATE,
    review_deadline DATE,
    reviewer_id UUID REFERENCES users(id) ON DELETE SET NULL, -- Assigned reviewer
    review_notes TEXT,
    feedback TEXT,
    is_late BOOLEAN DEFAULT false,
    late_reason TEXT,
    metadata JSONB DEFAULT '{}', -- Additional metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Submission documents (links to documents table)
CREATE TABLE submission_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID REFERENCES submissions(id) ON DELETE CASCADE NOT NULL,
    document_id UUID REFERENCES documents(id) ON DELETE CASCADE NOT NULL,
    document_type VARCHAR(50), -- e.g., "main", "appendix", "references"
    is_required BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(submission_id, document_id)
);

-- Submission workflow history
CREATE TABLE submission_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id UUID REFERENCES submissions(id) ON DELETE CASCADE NOT NULL,
    action VARCHAR(50) NOT NULL, -- e.g., "submitted", "reviewed", "approved", "rejected"
    performed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    previous_status VARCHAR(50),
    new_status VARCHAR(50),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 3. COMMITTEE MANAGEMENT
-- ============================================

CREATE TABLE committees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id UUID REFERENCES universities(id) ON DELETE CASCADE NOT NULL,
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(255) NOT NULL, -- e.g., "Thesis Defense Committee"
    committee_type VARCHAR(50) DEFAULT 'defense' CHECK (committee_type IN ('proposal', 'progress', 'defense', 'examination', 'advisory')),
    purpose TEXT,
    status VARCHAR(50) DEFAULT 'forming' CHECK (status IN ('forming', 'formed', 'scheduled', 'in-progress', 'completed', 'cancelled')),
    scheduled_date TIMESTAMP WITH TIME ZONE,
    location VARCHAR(255),
    meeting_link VARCHAR(500), -- For virtual meetings
    duration_minutes INTEGER DEFAULT 120,
    chair_id UUID REFERENCES users(id) ON DELETE SET NULL, -- Committee chair
    secretary_id UUID REFERENCES users(id) ON DELETE SET NULL, -- Committee secretary
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Committee members
CREATE TABLE committee_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    committee_id UUID REFERENCES committees(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    role VARCHAR(50) DEFAULT 'member' CHECK (role IN ('chair', 'secretary', 'member', 'external-examiner', 'internal-examiner', 'supervisor', 'observer')),
    is_required BOOLEAN DEFAULT true, -- Required for quorum
    attendance_status VARCHAR(50) DEFAULT 'pending' CHECK (attendance_status IN ('pending', 'confirmed', 'declined', 'attended', 'absent')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(committee_id, user_id)
);

-- Committee decisions/resolutions
CREATE TABLE committee_decisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    committee_id UUID REFERENCES committees(id) ON DELETE CASCADE NOT NULL,
    decision_type VARCHAR(50) NOT NULL CHECK (decision_type IN ('approval', 'conditional-approval', 'revision-required', 'rejection', 'deferral', 'other')),
    decision_text TEXT NOT NULL,
    conditions TEXT, -- Conditions if conditional approval
    voted_by UUID REFERENCES users(id) ON DELETE SET NULL, -- Who made the decision
    voting_result JSONB, -- Voting details if applicable
    is_final BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 4. GRADING SYSTEM
-- ============================================

CREATE TABLE grading_criteria (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id UUID REFERENCES universities(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(255) NOT NULL, -- e.g., "Thesis Defense", "Proposal Review", "Final Submission"
    description TEXT,
    criteria_type VARCHAR(50) DEFAULT 'rubric' CHECK (criteria_type IN ('rubric', 'points', 'percentage', 'pass-fail')),
    max_score DECIMAL(10, 2),
    passing_score DECIMAL(10, 2),
    weight DECIMAL(5, 2) DEFAULT 1.00, -- Weight in final grade calculation
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Grading rubric items
CREATE TABLE grading_rubric_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grading_criteria_id UUID REFERENCES grading_criteria(id) ON DELETE CASCADE NOT NULL,
    category VARCHAR(255) NOT NULL, -- e.g., "Content", "Methodology", "Writing Quality"
    description TEXT,
    max_points DECIMAL(10, 2) NOT NULL,
    weight DECIMAL(5, 2) DEFAULT 1.00,
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Grades/Evaluations
CREATE TABLE grades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    submission_id UUID REFERENCES submissions(id) ON DELETE SET NULL,
    committee_id UUID REFERENCES committees(id) ON DELETE SET NULL,
    grading_criteria_id UUID REFERENCES grading_criteria(id) ON DELETE RESTRICT NOT NULL,
    graded_by UUID REFERENCES users(id) ON DELETE SET NULL NOT NULL, -- Who gave the grade
    score DECIMAL(10, 2) NOT NULL,
    max_score DECIMAL(10, 2) NOT NULL,
    percentage DECIMAL(5, 2) GENERATED ALWAYS AS (CASE WHEN max_score > 0 THEN (score / max_score * 100) ELSE 0 END) STORED,
    letter_grade VARCHAR(10), -- e.g., "A+", "A", "B+", "Pass", "Fail"
    feedback TEXT,
    rubric_scores JSONB, -- Detailed rubric scores if applicable
    is_final BOOLEAN DEFAULT false,
    is_published BOOLEAN DEFAULT false, -- Whether student can see it
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT valid_score_range CHECK (score >= 0 AND score <= max_score)
);

-- Final project grades (aggregated)
CREATE TABLE project_grades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    academic_year_id UUID REFERENCES academic_years(id) ON DELETE SET NULL,
    final_score DECIMAL(10, 2),
    final_percentage DECIMAL(5, 2),
    letter_grade VARCHAR(10),
    grade_breakdown JSONB, -- Breakdown of all component grades
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    calculated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    is_final BOOLEAN DEFAULT false,
    is_published BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(project_id, academic_year_id)
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

CREATE INDEX idx_academic_years_university_id ON academic_years(university_id);
CREATE INDEX idx_academic_years_active ON academic_years(is_active);
CREATE INDEX idx_academic_periods_year_id ON academic_periods(academic_year_id);
CREATE INDEX idx_academic_periods_active ON academic_periods(is_active);

CREATE INDEX idx_submission_types_university_id ON submission_types(university_id);
CREATE INDEX idx_submissions_project_id ON submissions(project_id);
CREATE INDEX idx_submissions_type_id ON submissions(submission_type_id);
CREATE INDEX idx_submissions_status ON submissions(status);
CREATE INDEX idx_submissions_submitted_by ON submissions(submitted_by);
CREATE INDEX idx_submission_documents_submission_id ON submission_documents(submission_id);
CREATE INDEX idx_submission_history_submission_id ON submission_history(submission_id);

CREATE INDEX idx_committees_university_id ON committees(university_id);
CREATE INDEX idx_committees_project_id ON committees(project_id);
CREATE INDEX idx_committees_status ON committees(status);
CREATE INDEX idx_committee_members_committee_id ON committee_members(committee_id);
CREATE INDEX idx_committee_members_user_id ON committee_members(user_id);
CREATE INDEX idx_committee_decisions_committee_id ON committee_decisions(committee_id);

CREATE INDEX idx_grading_criteria_university_id ON grading_criteria(university_id);
CREATE INDEX idx_grading_rubric_items_criteria_id ON grading_rubric_items(grading_criteria_id);
CREATE INDEX idx_grades_project_id ON grades(project_id);
CREATE INDEX idx_grades_submission_id ON grades(submission_id);
CREATE INDEX idx_grades_committee_id ON grades(committee_id);
CREATE INDEX idx_grades_graded_by ON grades(graded_by);
CREATE INDEX idx_project_grades_project_id ON project_grades(project_id);
CREATE INDEX idx_project_grades_academic_year_id ON project_grades(academic_year_id);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

ALTER TABLE academic_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE academic_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE submission_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE submission_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE submission_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE committees ENABLE ROW LEVEL SECURITY;
ALTER TABLE committee_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE committee_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE grading_criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE grading_rubric_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE grades ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_grades ENABLE ROW LEVEL SECURITY;

-- ============================================
-- RLS POLICIES (Basic - should be customized per university)
-- ============================================

-- Academic Years: Users can view their university's academic years
CREATE POLICY "Users can view their university academic years"
    ON academic_years FOR SELECT
    USING (
        university_id IN (
            SELECT university_id FROM users WHERE id = auth.uid()
        )
    );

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

-- Submissions: Students can view their own, supervisors can view their students'
CREATE POLICY "Users can view relevant submissions"
    ON submissions FOR SELECT
    USING (
        project_id IN (
            SELECT id FROM projects 
            WHERE student_id = auth.uid() 
            OR supervisor_id = auth.uid()
            OR university_id IN (
                SELECT university_id FROM users WHERE id = auth.uid() AND role = 'admin'
            )
        )
    );

-- Committees: Users can view committees for their projects
CREATE POLICY "Users can view relevant committees"
    ON committees FOR SELECT
    USING (
        project_id IN (
            SELECT id FROM projects 
            WHERE student_id = auth.uid() 
            OR supervisor_id = auth.uid()
            OR university_id IN (
                SELECT university_id FROM users WHERE id = auth.uid() AND role = 'admin'
            )
        )
        OR id IN (
            SELECT committee_id FROM committee_members WHERE user_id = auth.uid()
        )
    );

-- Grades: Students can view their own published grades
CREATE POLICY "Users can view relevant grades"
    ON grades FOR SELECT
    USING (
        project_id IN (
            SELECT id FROM projects WHERE student_id = auth.uid()
        )
        AND is_published = true
        OR graded_by = auth.uid()
        OR project_id IN (
            SELECT id FROM projects 
            WHERE supervisor_id = auth.uid()
            OR university_id IN (
                SELECT university_id FROM users WHERE id = auth.uid() AND role = 'admin'
            )
        )
    );

