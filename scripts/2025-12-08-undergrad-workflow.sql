-- Undergraduate Dissertation Workflow v2.0 Schema Update
-- Run after existing baseline + department head scripts

BEGIN;

------------------------------------------------------------
-- Academic Year hardening
------------------------------------------------------------

CREATE UNIQUE INDEX IF NOT EXISTS academic_years_one_active_per_uni
ON academic_years(university_id)
WHERE is_active = true;

-- Ensure only one global active year when multi-tenant disabled
CREATE UNIQUE INDEX IF NOT EXISTS academic_year_single_active
ON academic_years(is_active)
WHERE is_active = true AND university_id IS NULL;

------------------------------------------------------------
-- Projects enhancements
------------------------------------------------------------

ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS academic_year_id UUID REFERENCES academic_years(id),
  ADD COLUMN IF NOT EXISTS workflow_stage TEXT DEFAULT 'topic' CHECK (
    workflow_stage IN ('topic','proposal','chapters','final','viva','archived')
  ),
  ADD COLUMN IF NOT EXISTS viva_status TEXT DEFAULT 'pending' CHECK (
    viva_status IN ('pending','scheduled','completed','reschedule_requested')
  ),
  ADD COLUMN IF NOT EXISTS plagiarism_score NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS plagiarism_flagged BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS final_document_id UUID REFERENCES documents(id),
  ADD COLUMN IF NOT EXISTS viva_result TEXT CHECK (
    viva_result IN ('pending','pass','fail','resubmit','deferred')
  ),
  ADD COLUMN IF NOT EXISTS supervisor_accepted_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS hod_approved_at TIMESTAMP WITH TIME ZONE;

UPDATE projects
SET academic_year_id = (
  SELECT id FROM academic_years WHERE is_active = true ORDER BY start_date DESC NULLS LAST LIMIT 1
)
WHERE academic_year_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_projects_academic_year_id ON projects(academic_year_id);
CREATE INDEX IF NOT EXISTS idx_projects_workflow_stage ON projects(workflow_stage);

------------------------------------------------------------
-- Users: track current academic year
------------------------------------------------------------

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS current_academic_year_id UUID REFERENCES academic_years(id);

UPDATE users
SET current_academic_year_id = (
  SELECT id FROM academic_years WHERE is_active = true ORDER BY start_date DESC NULLS LAST LIMIT 1
)
WHERE current_academic_year_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_users_current_year ON users(current_academic_year_id);

------------------------------------------------------------
-- Supervisor capacity + assignments
------------------------------------------------------------

CREATE TABLE IF NOT EXISTS supervisor_capacities (
  supervisor_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  research_areas TEXT[] DEFAULT ARRAY[]::TEXT[],
  max_capacity INT NOT NULL DEFAULT 5,
  current_load INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TRIGGER update_supervisor_capacities_updated_at
  BEFORE UPDATE ON supervisor_capacities
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE supervisor_assignments
  ADD COLUMN IF NOT EXISTS academic_year_id UUID REFERENCES academic_years(id),
  ADD COLUMN IF NOT EXISTS research_match_score NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS research_overlap TEXT[],
  ADD COLUMN IF NOT EXISTS respond_by TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS responded_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS decision_comment TEXT,
  ADD COLUMN IF NOT EXISTS escalation_level INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS escalation_status TEXT DEFAULT 'none' CHECK (
    escalation_status IN ('none','reminder_sent','escalated')
  );

UPDATE supervisor_assignments
SET academic_year_id = (
  SELECT id FROM academic_years WHERE is_active = true ORDER BY start_date DESC NULLS LAST LIMIT 1
)
WHERE academic_year_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_supervisor_assignments_academic_year_id ON supervisor_assignments(academic_year_id);
CREATE INDEX IF NOT EXISTS idx_supervisor_assignments_status ON supervisor_assignments(status);

------------------------------------------------------------
-- Topic submissions + proposals
------------------------------------------------------------

ALTER TABLE topic_submissions
  DROP CONSTRAINT IF EXISTS topic_submissions_student_id_key,
  ADD COLUMN IF NOT EXISTS academic_year_id UUID REFERENCES academic_years(id),
  ADD COLUMN IF NOT EXISTS supervisor_id UUID REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS proposal_status TEXT DEFAULT 'pending' CHECK (
    proposal_status IN ('pending','under_review','approved','rejected','revision_requested')
  ),
  ADD COLUMN IF NOT EXISTS supervisor_approved BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS supervisor_comments TEXT;

UPDATE topic_submissions
SET academic_year_id = (
  SELECT id FROM academic_years WHERE is_active = true ORDER BY start_date DESC NULLS LAST LIMIT 1
)
WHERE academic_year_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_topic_submissions_academic_year ON topic_submissions(academic_year_id);
CREATE INDEX IF NOT EXISTS idx_topic_submissions_supervisor ON topic_submissions(supervisor_id);

------------------------------------------------------------
-- Documents & versioning
------------------------------------------------------------

CREATE TABLE IF NOT EXISTS document_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  version_number INT NOT NULL,
  uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
  storage_path TEXT NOT NULL,
  version_comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(document_id, version_number)
);

CREATE INDEX IF NOT EXISTS idx_document_versions_document_id ON document_versions(document_id);

ALTER TABLE documents
  ADD COLUMN IF NOT EXISTS document_type TEXT DEFAULT 'other' CHECK (
    document_type IN ('topic','proposal','chapter','final','viva','other')
  ),
  ADD COLUMN IF NOT EXISTS chapter_number INT,
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::JSONB,
  ADD COLUMN IF NOT EXISTS latest_version_id UUID,
  ADD COLUMN IF NOT EXISTS version_count INT DEFAULT 1;

ALTER TABLE documents
  ADD CONSTRAINT documents_latest_version_fk
  FOREIGN KEY (latest_version_id)
  REFERENCES document_versions(id)
  ON DELETE SET NULL;

------------------------------------------------------------
-- Chapters & reviews
------------------------------------------------------------

CREATE TABLE IF NOT EXISTS chapters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  chapter_number INT NOT NULL,
  title TEXT,
  status TEXT DEFAULT 'draft' CHECK (
    status IN ('draft','submitted','under_review','revision_requested','approved')
  ),
  current_document_id UUID REFERENCES documents(id) ON DELETE SET NULL,
  submitted_at TIMESTAMP WITH TIME ZONE,
  approved_at TIMESTAMP WITH TIME ZONE,
  revision_requested_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(project_id, chapter_number)
);

CREATE INDEX IF NOT EXISTS idx_chapters_project_id ON chapters(project_id);
CREATE INDEX IF NOT EXISTS idx_chapters_status ON chapters(status);

CREATE TRIGGER update_chapters_updated_at
  BEFORE UPDATE ON chapters
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TABLE IF NOT EXISTS chapter_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_id UUID REFERENCES chapters(id) ON DELETE CASCADE,
  reviewer_id UUID REFERENCES users(id) ON DELETE SET NULL,
  comment TEXT NOT NULL,
  status TEXT DEFAULT 'comment' CHECK (
    status IN ('comment','revision_request','approval_note')
  ),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chapter_reviews_chapter_id ON chapter_reviews(chapter_id);

------------------------------------------------------------
-- Final submissions & viva workflow
------------------------------------------------------------

CREATE TABLE IF NOT EXISTS viva_panels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  scheduled_at TIMESTAMP WITH TIME ZONE,
  venue TEXT,
  result TEXT CHECK (result IN ('pending','pass','fail','resubmit','deferred')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TRIGGER update_viva_panels_updated_at
  BEFORE UPDATE ON viva_panels
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TABLE IF NOT EXISTS viva_panel_members (
  panel_id UUID REFERENCES viva_panels(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  member_role TEXT DEFAULT 'member',
  invited_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  response_status TEXT DEFAULT 'pending' CHECK (
    response_status IN ('pending','accepted','declined')
  ),
  PRIMARY KEY (panel_id, user_id)
);

CREATE TABLE IF NOT EXISTS final_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  document_id UUID REFERENCES documents(id) ON DELETE SET NULL,
  plagiarism_checked BOOLEAN DEFAULT false,
  plagiarism_score NUMERIC(5,2),
  format_checked BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'pending' CHECK (
    status IN ('pending','under_review','approved','rejected','revision_requested')
  ),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TRIGGER update_final_submissions_updated_at
  BEFORE UPDATE ON final_submissions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

------------------------------------------------------------
-- Notifications metadata
------------------------------------------------------------

ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS channel TEXT DEFAULT 'in_app' CHECK (
    channel IN ('in_app','email','sms','push')
  ),
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::JSONB,
  ADD COLUMN IF NOT EXISTS sent_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS email_job_id TEXT;

CREATE INDEX IF NOT EXISTS idx_notifications_channel ON notifications(channel);

------------------------------------------------------------
-- Audit log helper for workflow actions
------------------------------------------------------------

ALTER TABLE audit_logs
  ADD COLUMN IF NOT EXISTS action_scope TEXT,
  ADD COLUMN IF NOT EXISTS academic_year_id UUID REFERENCES academic_years(id);

CREATE INDEX IF NOT EXISTS idx_audit_logs_academic_year_id ON audit_logs(academic_year_id);

------------------------------------------------------------
-- Row Level Security for new tables
------------------------------------------------------------

ALTER TABLE supervisor_capacities ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE chapter_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE viva_panels ENABLE ROW LEVEL SECURITY;
ALTER TABLE viva_panel_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE final_submissions ENABLE ROW LEVEL SECURITY;

-- Supervisor capacities
CREATE POLICY IF NOT EXISTS "Supervisor capacity self" ON supervisor_capacities
  FOR SELECT USING (supervisor_id = auth.uid());

CREATE POLICY IF NOT EXISTS "Supervisor capacity admin hod" ON supervisor_capacities
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
    OR EXISTS (
      SELECT 1
      FROM users hod
      JOIN users sup ON sup.id = supervisor_capacities.supervisor_id
      WHERE hod.id = auth.uid()
        AND hod.role = 'department_head'
        AND (
          hod.department_id = sup.department_id
          OR (hod.department IS NOT NULL AND hod.department = sup.department)
        )
    )
  );

-- Document versions
CREATE POLICY IF NOT EXISTS "Document version stakeholders" ON document_versions
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM documents d
      JOIN projects p ON p.id = d.project_id
      WHERE d.id = document_versions.document_id
        AND (
          p.student_id = auth.uid()
          OR p.supervisor_id = auth.uid()
          OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('department_head','admin'))
        )
    )
  );

-- Chapters
CREATE POLICY IF NOT EXISTS "Chapters stakeholders" ON chapters
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM projects p
      JOIN users student ON student.id = p.student_id
      WHERE p.id = chapters.project_id
        AND (
          p.student_id = auth.uid()
          OR p.supervisor_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM users hod
            WHERE hod.id = auth.uid()
              AND hod.role = 'department_head'
              AND (
                hod.department_id = student.department_id
                OR (hod.department IS NOT NULL AND hod.department = student.department)
              )
          )
          OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
        )
    )
  );

CREATE POLICY IF NOT EXISTS "Chapters student write" ON chapters
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = chapters.project_id
        AND p.student_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = chapters.project_id
        AND p.student_id = auth.uid()
    )
  );

CREATE POLICY IF NOT EXISTS "Chapters reviewer write" ON chapters
  FOR UPDATE USING (
    EXISTS (
      SELECT 1
      FROM projects p
      JOIN users student ON student.id = p.student_id
      WHERE p.id = chapters.project_id
        AND (
          p.supervisor_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM users hod
            WHERE hod.id = auth.uid()
              AND hod.role = 'department_head'
              AND (
                hod.department_id = student.department_id
                OR (hod.department IS NOT NULL AND hod.department = student.department)
              )
          )
          OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
        )
    )
  );

-- Chapter reviews
CREATE POLICY IF NOT EXISTS "Chapter reviews read" ON chapter_reviews
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM chapters c
      JOIN projects p ON p.id = c.project_id
      WHERE c.id = chapter_reviews.chapter_id
        AND (
          p.student_id = auth.uid()
          OR p.supervisor_id = auth.uid()
          OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('department_head','admin'))
        )
    )
  );

CREATE POLICY IF NOT EXISTS "Chapter reviews write" ON chapter_reviews
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM chapters c
      JOIN projects p ON p.id = c.project_id
      WHERE c.id = chapter_reviews.chapter_id
        AND (
          p.supervisor_id = auth.uid()
          OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('department_head','admin'))
        )
    )
  );

-- Viva panels
CREATE POLICY IF NOT EXISTS "Viva panels read" ON viva_panels
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM projects p
      JOIN users student ON student.id = p.student_id
      WHERE p.id = viva_panels.project_id
        AND (
          p.student_id = auth.uid()
          OR p.supervisor_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM users hod
            WHERE hod.id = auth.uid()
              AND hod.role = 'department_head'
              AND (
                hod.department_id = student.department_id
                OR (hod.department IS NOT NULL AND hod.department = student.department)
              )
          )
          OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
        )
    )
  );

CREATE POLICY IF NOT EXISTS "Viva panels manage" ON viva_panels
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
    OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'department_head')
  );

CREATE POLICY IF NOT EXISTS "Viva panel members read" ON viva_panel_members
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM viva_panels vp
      JOIN projects p ON p.id = vp.project_id
      WHERE vp.id = viva_panel_members.panel_id
        AND (
          p.student_id = auth.uid()
          OR p.supervisor_id = auth.uid()
          OR viva_panel_members.user_id = auth.uid()
          OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('department_head','admin'))
        )
    )
  );

-- Final submissions
CREATE POLICY IF NOT EXISTS "Final submissions read" ON final_submissions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = final_submissions.project_id
        AND (
          p.student_id = auth.uid()
          OR p.supervisor_id = auth.uid()
          OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('department_head','admin'))
        )
    )
  );

CREATE POLICY IF NOT EXISTS "Final submissions student insert" ON final_submissions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = final_submissions.project_id
        AND p.student_id = auth.uid()
    )
  );

CREATE POLICY IF NOT EXISTS "Final submissions reviewer update" ON final_submissions
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = final_submissions.project_id
        AND (
          p.supervisor_id = auth.uid()
          OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('department_head','admin'))
        )
    )
  );

COMMIT;


