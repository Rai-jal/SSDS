-- Enable RLS and add department-scoped access for quality_checks
-- Run in Supabase SQL editor or via migration pipeline

-- Ensure table exists
-- CREATE TABLE IF NOT EXISTS quality_checks (...);

-- Enable RLS
ALTER TABLE quality_checks ENABLE ROW LEVEL SECURITY;

-- Drop old policies if they exist to avoid duplicates
DROP POLICY IF EXISTS "hods can read dept quality checks" ON quality_checks;
DROP POLICY IF EXISTS "students can read own quality checks" ON quality_checks;
DROP POLICY IF EXISTS "supervisors can read assigned quality checks" ON quality_checks;
DROP POLICY IF EXISTS "admins can read quality checks" ON quality_checks;

-- Admins: full access
CREATE POLICY "admins can read quality checks"
ON quality_checks
FOR SELECT
USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);

-- Students: only their own
CREATE POLICY "students can read own quality checks"
ON quality_checks
FOR SELECT
USING (requested_by = auth.uid());

-- Supervisors: only projects they supervise
CREATE POLICY "supervisors can read assigned quality checks"
ON quality_checks
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM projects
    WHERE projects.id = quality_checks.project_id
      AND projects.supervisor_id = auth.uid()
  )
);

-- Department heads: only within their department
CREATE POLICY "hods can read dept quality checks"
ON quality_checks
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM users hod
    JOIN projects p ON p.id = quality_checks.project_id
    JOIN users s ON s.id = p.student_id
    WHERE hod.id = auth.uid()
      AND hod.role = 'department_head'
      AND (
        (hod.department_id IS NOT NULL AND s.department_id = hod.department_id)
        OR (hod.department IS NOT NULL AND s.department = hod.department)
      )
  )
);

-- Optional: restrict INSERT/UPDATE/DELETE similarly if needed by your workflows
-- Example: only students create their own requests
-- CREATE POLICY "students can create own quality checks"
-- ON quality_checks FOR INSERT WITH CHECK (requested_by = auth.uid());

-- Example: supervisors/department heads update statuses for their scope
-- CREATE POLICY "assigned staff can update quality checks"
-- ON quality_checks FOR UPDATE USING (
--   EXISTS (
--     SELECT 1 FROM projects
--     WHERE projects.id = quality_checks.project_id
--       AND (projects.supervisor_id = auth.uid()
--         OR EXISTS (
--           SELECT 1 FROM users hod
--           JOIN users s ON s.id = projects.student_id
--           WHERE hod.id = auth.uid()
--             AND hod.role = 'department_head'
--             AND (
--               (hod.department_id IS NOT NULL AND s.department_id = hod.department_id)
--               OR (hod.department IS NOT NULL AND s.department = hod.department)
--             )
--         )
--       )
--   )
-- );

