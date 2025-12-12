-- Sierra Leone University Dissertation Workflow Extensions
-- Aligns schema with official multi-phase process

-- =========================================================
-- PHASE 1: FACULTY / PROGRAMME SETUP
-- =========================================================

CREATE TABLE IF NOT EXISTS faculties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id UUID REFERENCES universities(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50),
    description TEXT,
    dean_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(university_id, name)
);

CREATE TABLE IF NOT EXISTS programmes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id UUID REFERENCES universities(id) ON DELETE CASCADE NOT NULL,
    faculty_id UUID REFERENCES faculties(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL,
    degree_level VARCHAR(50) DEFAULT 'BSc',
    duration_years INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT true,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(university_id, code)
);

CREATE TABLE IF NOT EXISTS programme_departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    programme_id UUID REFERENCES programmes(id) ON DELETE CASCADE NOT NULL,
    department_id UUID REFERENCES departments(id) ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(programme_id, department_id)
);

CREATE INDEX IF NOT EXISTS idx_faculties_university_id ON faculties(university_id);
CREATE INDEX IF NOT EXISTS idx_programmes_faculty_id ON programmes(faculty_id);
CREATE INDEX IF NOT EXISTS idx_programmes_university_id ON programmes(university_id);
CREATE INDEX IF NOT EXISTS idx_prog_departments_programme_id ON programme_departments(programme_id);

ALTER TABLE faculties ENABLE ROW LEVEL SECURITY;
ALTER TABLE programmes ENABLE ROW LEVEL SECURITY;
ALTER TABLE programme_departments ENABLE ROW LEVEL SECURITY;

-- =========================================================
-- PHASE 2: STUDENT REGISTRATION & ELIGIBILITY
-- =========================================================

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS faculty_id UUID REFERENCES faculties(id) ON DELETE SET NULL;

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS programme_id UUID REFERENCES programmes(id) ON DELETE SET NULL;

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS eligibility_status VARCHAR(20) DEFAULT 'pending'
        CHECK (eligibility_status IN ('pending', 'approved', 'declined'));

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS dissertation_stage VARCHAR(40) DEFAULT 'registration'
        CHECK (dissertation_stage IN (
            'registration',
            'proposal',
            'supervision',
            'quality_check',
            'viva',
            'archived'
        ));

CREATE TABLE IF NOT EXISTS student_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    bio TEXT,
    research_interest TEXT,
    experience TEXT,
    transcript_url TEXT,
    eligibility_notes TEXT,
    approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_stage_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    stage VARCHAR(40) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending'
        CHECK (status IN ('pending', 'in_progress', 'completed', 'blocked')),
    percentage INTEGER DEFAULT 0 CHECK (percentage BETWEEN 0 AND 100),
    notes TEXT,
    completed_at TIMESTAMPTZ,
    last_updated TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(student_id, stage)
);

CREATE INDEX IF NOT EXISTS idx_student_profiles_student_id ON student_profiles(student_id);
CREATE INDEX IF NOT EXISTS idx_stage_progress_student_id ON student_stage_progress(student_id);

ALTER TABLE student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_stage_progress ENABLE ROW LEVEL SECURITY;

-- =========================================================
-- PHASE 3: TOPIC PROPOSAL & REVIEWS
-- =========================================================

CREATE TABLE IF NOT EXISTS topic_proposals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    academic_year_id UUID REFERENCES academic_years(id) ON DELETE SET NULL,
    assigned_supervisor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    title VARCHAR(500) NOT NULL,
    abstract TEXT NOT NULL,
    problem_statement TEXT,
    objectives TEXT,
    methodology TEXT,
    keywords TEXT[],
    status VARCHAR(30) DEFAULT 'submitted'
        CHECK (status IN ('draft', 'submitted', 'under_review', 'modification_requested', 'supervisor_approved', 'hod_approved', 'rejected')),
    version INTEGER DEFAULT 1,
    submitted_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS proposal_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    proposal_id UUID REFERENCES topic_proposals(id) ON DELETE CASCADE NOT NULL,
    reviewer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    reviewer_role VARCHAR(30) CHECK (reviewer_role IN ('hod', 'supervisor')),
    decision VARCHAR(30) NOT NULL CHECK (decision IN ('approved', 'modifications', 'rejected')),
    comments TEXT,
    version INTEGER DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_topic_proposals_student_id ON topic_proposals(student_id);
CREATE INDEX IF NOT EXISTS idx_topic_proposals_status ON topic_proposals(status);
CREATE INDEX IF NOT EXISTS idx_proposal_reviews_proposal_id ON proposal_reviews(proposal_id);

ALTER TABLE topic_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposal_reviews ENABLE ROW LEVEL SECURITY;

-- =========================================================
-- PHASE 4: CHAPTER SUBMISSIONS & SUPERVISION
-- =========================================================

CREATE TABLE IF NOT EXISTS chapter_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    student_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    chapter_number INTEGER NOT NULL CHECK (chapter_number BETWEEN 1 AND 10),
    document_id UUID REFERENCES documents(id) ON DELETE SET NULL,
    version INTEGER DEFAULT 1,
    status VARCHAR(30) DEFAULT 'submitted'
        CHECK (status IN ('submitted', 'under_review', 'needs_revision', 'approved')),
    submitted_at TIMESTAMPTZ DEFAULT NOW(),
    approved_at TIMESTAMPTZ,
    feedback_summary TEXT,
    locked_until TIMESTAMPTZ,
    UNIQUE(project_id, chapter_number, version)
);

CREATE TABLE IF NOT EXISTS chapter_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_submission_id UUID REFERENCES chapter_submissions(id) ON DELETE CASCADE NOT NULL,
    reviewer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    decision VARCHAR(30) NOT NULL CHECK (decision IN ('approved', 'needs_revision')),
    comments TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE chapter_reviews
    ADD COLUMN IF NOT EXISTS chapter_submission_id UUID REFERENCES chapter_submissions(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_chapter_submissions_project_id ON chapter_submissions(project_id);
CREATE INDEX IF NOT EXISTS idx_chapter_submissions_status ON chapter_submissions(status);
CREATE INDEX IF NOT EXISTS idx_chapter_reviews_submission_id ON chapter_reviews(chapter_submission_id);

ALTER TABLE chapter_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chapter_reviews ENABLE ROW LEVEL SECURITY;

-- =========================================================
-- PHASE 5: QUALITY & PLAGIARISM CHECKS
-- =========================================================

CREATE TABLE IF NOT EXISTS quality_checks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    submission_id UUID REFERENCES chapter_submissions(id) ON DELETE SET NULL,
    requested_by UUID REFERENCES users(id) ON DELETE SET NULL,
    performed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    similarity_score NUMERIC(5,2),
    ai_score NUMERIC(5,2),
    status VARCHAR(30) DEFAULT 'pending'
        CHECK (status IN ('pending', 'in_progress', 'passed', 'failed')),
    report_url TEXT,
    comments TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_quality_checks_project_id ON quality_checks(project_id);
ALTER TABLE quality_checks ENABLE ROW LEVEL SECURITY;

-- =========================================================
-- PHASE 6: VIVA & ARCHIVING
-- =========================================================

CREATE TABLE IF NOT EXISTS viva_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    scheduled_by UUID REFERENCES users(id) ON DELETE SET NULL,
    scheduled_at TIMESTAMPTZ NOT NULL,
    location VARCHAR(255),
    virtual_link VARCHAR(500),
    status VARCHAR(30) DEFAULT 'scheduled'
        CHECK (status IN ('scheduled', 'in_progress', 'completed', 'cancelled')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS viva_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    viva_event_id UUID REFERENCES viva_events(id) ON DELETE CASCADE NOT NULL,
    evaluator_id UUID REFERENCES users(id) ON DELETE SET NULL,
    score NUMERIC(5,2) CHECK (score BETWEEN 0 AND 100),
    remarks TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS thesis_archive (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    academic_year_id UUID REFERENCES academic_years(id) ON DELETE SET NULL,
    document_id UUID REFERENCES documents(id) ON DELETE SET NULL,
    archived_by UUID REFERENCES users(id) ON DELETE SET NULL,
    archived_at TIMESTAMPTZ DEFAULT NOW(),
    keywords TEXT[],
    access_level VARCHAR(20) DEFAULT 'private' CHECK (access_level IN ('private', 'internal', 'public')),
    notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_viva_events_project_id ON viva_events(project_id);
CREATE INDEX IF NOT EXISTS idx_thesis_archive_project_id ON thesis_archive(project_id);

ALTER TABLE viva_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE viva_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE thesis_archive ENABLE ROW LEVEL SECURITY;

-- =========================================================
-- COMMENTS & AUDIT TRAIL
-- =========================================================

CREATE TABLE IF NOT EXISTS workflow_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type VARCHAR(40) NOT NULL,
    entity_id UUID NOT NULL,
    author_id UUID REFERENCES users(id) ON DELETE SET NULL,
    visibility VARCHAR(20) DEFAULT 'internal' CHECK (visibility IN ('internal', 'shared', 'public')),
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workflow_comments_entity ON workflow_comments(entity_type, entity_id);
ALTER TABLE workflow_comments ENABLE ROW LEVEL SECURITY;

-- =========================================================
-- PERMISSIONS
-- =========================================================

GRANT ALL ON faculties, programmes, programme_departments TO authenticated;
GRANT ALL ON student_profiles, student_stage_progress TO authenticated;
GRANT ALL ON topic_proposals, proposal_reviews TO authenticated;
GRANT ALL ON chapter_submissions, chapter_reviews TO authenticated;
GRANT ALL ON quality_checks, viva_events, viva_scores, thesis_archive TO authenticated;
GRANT ALL ON workflow_comments TO authenticated;


