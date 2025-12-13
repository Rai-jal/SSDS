-- Create Departments and Programmes Tables for Admin Management
-- This script creates the proper schema for department and programme management

-- =========================================================
-- CREATE DEPARTMENTS TABLE (if not exists)
-- =========================================================

CREATE TABLE IF NOT EXISTS departments (
    id VARCHAR(100) PRIMARY KEY,
    university_id UUID REFERENCES universities(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50),
    description TEXT,
    head_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(university_id, name)
);

-- =========================================================
-- CREATE PROGRAMMES TABLE (if not exists)
-- =========================================================

CREATE TABLE IF NOT EXISTS programmes (
    id VARCHAR(150) PRIMARY KEY,
    department_id VARCHAR(100) REFERENCES departments(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50),
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(department_id, name)
);

-- =========================================================
-- CREATE INDEXES FOR PERFORMANCE
-- =========================================================

CREATE INDEX IF NOT EXISTS idx_departments_university_id ON departments(university_id);
CREATE INDEX IF NOT EXISTS idx_departments_head_id ON departments(head_id);
CREATE INDEX IF NOT EXISTS idx_programmes_department_id ON programmes(department_id);

-- =========================================================
-- ADD UPDATED_AT TRIGGERS
-- =========================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_departments_updated_at ON departments;
CREATE TRIGGER update_departments_updated_at 
    BEFORE UPDATE ON departments 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_programmes_updated_at ON programmes;
CREATE TRIGGER update_programmes_updated_at 
    BEFORE UPDATE ON programmes 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =========================================================
-- ENABLE ROW LEVEL SECURITY
-- =========================================================

ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE programmes ENABLE ROW LEVEL SECURITY;

-- =========================================================
-- CREATE RLS POLICIES FOR DEPARTMENTS
-- =========================================================

-- Admin policy: Full access
DROP POLICY IF EXISTS departments_admin_access ON departments;
CREATE POLICY departments_admin_access ON departments
    AS PERMISSIVE
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM users
            WHERE users.id = auth.uid()
            AND users.role = 'admin'
            AND users.university_id = departments.university_id
        )
    );

-- Department Head policy: Read own department
DROP POLICY IF EXISTS departments_head_read ON departments;
CREATE POLICY departments_head_read ON departments
    AS PERMISSIVE
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM users
            WHERE users.id = auth.uid()
            AND users.role = 'department_head'
            AND users.department_id = departments.id
        )
        OR
        departments.head_id = auth.uid()
    );

-- =========================================================
-- CREATE RLS POLICIES FOR PROGRAMMES
-- =========================================================

-- Admin policy: Full access
DROP POLICY IF EXISTS programmes_admin_access ON programmes;
CREATE POLICY programmes_admin_access ON programmes
    AS PERMISSIVE
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM users
            WHERE users.id = auth.uid()
            AND users.role = 'admin'
            AND users.university_id = (SELECT university_id FROM departments WHERE id = programmes.department_id)
        )
    );

-- Department Head policy: Read own department's programmes
DROP POLICY IF EXISTS programmes_head_read ON programmes;
CREATE POLICY programmes_head_read ON programmes
    AS PERMISSIVE
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM users
            WHERE users.id = auth.uid()
            AND users.role = 'department_head'
            AND users.department_id = programmes.department_id
        )
    );

-- =========================================================
-- GRANT PERMISSIONS
-- =========================================================

GRANT ALL ON departments TO authenticated;
GRANT ALL ON programmes TO authenticated;

-- Make sure anon users cannot access
REVOKE ALL ON departments FROM anon;
REVOKE ALL ON programmes FROM anon;

-- Success message
SELECT 'Departments and Programmes tables created successfully!' as result;
