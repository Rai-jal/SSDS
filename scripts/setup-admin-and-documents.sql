-- ============================================================================
-- A+ Creation: Complete RLS and Storage Setup
-- This script sets up Row Level Security policies and Storage policies
-- to allow:
-- 1. Admins to create/update/delete users
-- 2. Students to upload documents to their projects
-- ============================================================================

-- ============================================================================
-- PART 1: USERS TABLE RLS POLICIES
-- ============================================================================

-- Enable RLS on users table (if not already enabled)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Users can view their own profile" ON users;
DROP POLICY IF EXISTS "Users can update their own profile" ON users;
DROP POLICY IF EXISTS "Admins can view all users" ON users;
DROP POLICY IF EXISTS "Admins can update all users" ON users;
DROP POLICY IF EXISTS "Admins can insert users" ON users;
DROP POLICY IF EXISTS "Admins can delete users" ON users;
DROP POLICY IF EXISTS "Allow user creation during signup" ON users;
DROP POLICY IF EXISTS "Allow authenticated users to view profiles" ON users;
DROP POLICY IF EXISTS "Service role can manage users" ON users;

-- 1. Users can view their own profile
CREATE POLICY "Users can view their own profile" ON users
    FOR SELECT 
    USING (auth.uid() = id);

-- 2. Users can update their own profile (non-sensitive fields)
-- Note: Role and is_active restrictions are enforced via trigger, not RLS
CREATE POLICY "Users can update their own profile" ON users
    FOR UPDATE 
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- 3. Admins can view all users
CREATE POLICY "Admins can view all users" ON users
    FOR SELECT 
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
            AND is_active = true
        )
    );

-- 4. Admins can insert (create) new users
-- Note: This works with service role key in API routes
-- For authenticated admin users, we also allow direct inserts
CREATE POLICY "Admins can insert users" ON users
    FOR INSERT 
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
            AND is_active = true
        )
    );

-- 5. Admins can update all users
CREATE POLICY "Admins can update all users" ON users
    FOR UPDATE 
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
            AND is_active = true
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
            AND is_active = true
        )
    );

-- 6. Admins can delete (soft delete) users
CREATE POLICY "Admins can delete users" ON users
    FOR DELETE 
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
            AND is_active = true
        )
        -- Prevent admins from deleting themselves
        AND auth.uid() != id
    );

-- 7. Allow user creation during signup (for public signup flow)
CREATE POLICY "Allow user creation during signup" ON users
    FOR INSERT 
    WITH CHECK (true);

-- 8. Allow authenticated users to view basic profile info (for dropdowns, etc.)
CREATE POLICY "Allow authenticated users to view profiles" ON users
    FOR SELECT 
    USING (auth.role() = 'authenticated');

-- ============================================================================
-- PART 2: DOCUMENTS TABLE RLS POLICIES
-- ============================================================================

-- Enable RLS on documents table (if not already enabled)
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Users can view project documents" ON documents;
DROP POLICY IF EXISTS "Users can upload documents" ON documents;
DROP POLICY IF EXISTS "Users can update their documents" ON documents;
DROP POLICY IF EXISTS "Users can delete their documents" ON documents;
DROP POLICY IF EXISTS "Supervisors can update document status" ON documents;
DROP POLICY IF EXISTS "Admins can view all documents" ON documents;

-- 1. Users can view documents for their projects
CREATE POLICY "Users can view project documents" ON documents
    FOR SELECT 
    USING (
        EXISTS (
            SELECT 1 FROM projects
            WHERE projects.id = documents.project_id
            AND (
                projects.student_id = auth.uid() OR
                projects.supervisor_id = auth.uid() OR
                EXISTS (
                    SELECT 1 FROM users
                    WHERE users.id = auth.uid()
                    AND users.role = 'admin'
                    AND users.is_active = true
                )
            )
        )
    );

-- 2. Students can upload documents to their projects
CREATE POLICY "Users can upload documents" ON documents
    FOR INSERT 
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM projects
            WHERE projects.id = documents.project_id
            AND (
                -- Students can upload to their own projects
                projects.student_id = auth.uid() OR
                -- Supervisors can also upload (for reference materials)
                projects.supervisor_id = auth.uid() OR
                -- Admins can upload to any project
                EXISTS (
                    SELECT 1 FROM users
                    WHERE users.id = auth.uid()
                    AND users.role = 'admin'
                    AND users.is_active = true
                )
            )
        )
        -- Ensure uploaded_by matches the authenticated user
        AND documents.uploaded_by = auth.uid()
    );

-- 3. Users can update their own documents (title, description, etc.)
CREATE POLICY "Users can update their documents" ON documents
    FOR UPDATE 
    USING (
        documents.uploaded_by = auth.uid() OR
        EXISTS (
            SELECT 1 FROM projects
            WHERE projects.id = documents.project_id
            AND projects.supervisor_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users
            WHERE users.id = auth.uid()
            AND users.role = 'admin'
            AND users.is_active = true
        )
    )
    WITH CHECK (
        documents.uploaded_by = auth.uid() OR
        EXISTS (
            SELECT 1 FROM projects
            WHERE projects.id = documents.project_id
            AND projects.supervisor_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users
            WHERE users.id = auth.uid()
            AND users.role = 'admin'
            AND users.is_active = true
        )
    );

-- 4. Supervisors can update document status and feedback
CREATE POLICY "Supervisors can update document status" ON documents
    FOR UPDATE 
    USING (
        EXISTS (
            SELECT 1 FROM projects
            WHERE projects.id = documents.project_id
            AND projects.supervisor_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users
            WHERE users.id = auth.uid()
            AND users.role = 'admin'
            AND users.is_active = true
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM projects
            WHERE projects.id = documents.project_id
            AND projects.supervisor_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users
            WHERE users.id = auth.uid()
            AND users.role = 'admin'
            AND users.is_active = true
        )
    );

-- 5. Users can delete their own documents
CREATE POLICY "Users can delete their documents" ON documents
    FOR DELETE 
    USING (
        documents.uploaded_by = auth.uid() OR
        EXISTS (
            SELECT 1 FROM projects
            WHERE projects.id = documents.project_id
            AND projects.supervisor_id = auth.uid()
        ) OR
        EXISTS (
            SELECT 1 FROM users
            WHERE users.id = auth.uid()
            AND users.role = 'admin'
            AND users.is_active = true
        )
    );

-- 6. Admins can view all documents
CREATE POLICY "Admins can view all documents" ON documents
    FOR SELECT 
    USING (
        EXISTS (
            SELECT 1 FROM users
            WHERE users.id = auth.uid()
            AND users.role = 'admin'
            AND users.is_active = true
        )
    );

-- ============================================================================
-- PART 3: PROJECTS TABLE RLS POLICIES (for document access)
-- ============================================================================

-- Enable RLS on projects table (if not already enabled)
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Users can view their projects" ON projects;
DROP POLICY IF EXISTS "Admins can view all projects" ON projects;

-- 1. Users can view their own projects
CREATE POLICY "Users can view their projects" ON projects
    FOR SELECT 
    USING (
        student_id = auth.uid() OR
        supervisor_id = auth.uid() OR
        EXISTS (
            SELECT 1 FROM users
            WHERE users.id = auth.uid()
            AND users.role = 'admin'
            AND users.is_active = true
        )
    );

-- 2. Admins can view all projects
CREATE POLICY "Admins can view all projects" ON projects
    FOR SELECT 
    USING (
        EXISTS (
            SELECT 1 FROM users
            WHERE users.id = auth.uid()
            AND users.role = 'admin'
            AND users.is_active = true
        )
    );

-- ============================================================================
-- PART 4: STORAGE BUCKET SETUP FOR DOCUMENTS
-- ============================================================================

-- Create storage bucket for documents (if it doesn't exist)
-- Note: This requires the storage extension to be enabled
-- Run this in Supabase Dashboard > Storage or via API

-- Insert bucket configuration (if using SQL)
-- The bucket should be created via Supabase Dashboard or API
-- Bucket name: 'documents'

-- ============================================================================
-- PART 5: STORAGE POLICIES FOR DOCUMENT UPLOADS
-- ============================================================================

-- These policies control access to files in the 'documents' storage bucket
-- Note: Run these in Supabase Dashboard > Storage > Policies

-- 1. Allow authenticated users to upload documents to their project folders
-- Policy Name: "Users can upload documents to their projects"
-- Bucket: documents
-- Operation: INSERT
-- Policy Definition:
/*
(
  bucket_id = 'documents'::text
  AND (
    (storage.foldername(name))[1] = (SELECT id::text FROM projects WHERE student_id = auth.uid() LIMIT 1)
    OR
    (storage.foldername(name))[1] = (SELECT id::text FROM projects WHERE supervisor_id = auth.uid() LIMIT 1)
    OR
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
      AND users.is_active = true
    )
  )
)
*/

-- 2. Allow users to view documents from their projects
-- Policy Name: "Users can view project documents"
-- Bucket: documents
-- Operation: SELECT
-- Policy Definition:
/*
(
  bucket_id = 'documents'::text
  AND (
    (storage.foldername(name))[1] IN (
      SELECT id::text FROM projects
      WHERE student_id = auth.uid() OR supervisor_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
      AND users.is_active = true
    )
  )
)
*/

-- 3. Allow users to update their own documents
-- Policy Name: "Users can update their documents"
-- Bucket: documents
-- Operation: UPDATE
-- Policy Definition:
/*
(
  bucket_id = 'documents'::text
  AND (
    (storage.foldername(name))[1] IN (
      SELECT id::text FROM projects
      WHERE student_id = auth.uid() OR supervisor_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
      AND users.is_active = true
    )
  )
)
*/

-- 4. Allow users to delete their own documents
-- Policy Name: "Users can delete their documents"
-- Bucket: documents
-- Operation: DELETE
-- Policy Definition:
/*
(
  bucket_id = 'documents'::text
  AND (
    (storage.foldername(name))[1] IN (
      SELECT id::text FROM projects
      WHERE student_id = auth.uid() OR supervisor_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
      AND users.is_active = true
    )
  )
)
*/

-- ============================================================================
-- PART 6: GRANT PERMISSIONS
-- ============================================================================

-- Grant necessary permissions to authenticated users
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Grant permissions to anon users for signup
GRANT USAGE ON SCHEMA public TO anon;
GRANT INSERT ON users TO anon;
GRANT SELECT ON universities TO anon;

-- ============================================================================
-- PART 7: HELPER FUNCTIONS
-- ============================================================================

-- Function to check if user is admin
CREATE OR REPLACE FUNCTION is_admin(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM users
        WHERE id = user_id
        AND role = 'admin'
        AND is_active = true
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user has access to project
CREATE OR REPLACE FUNCTION has_project_access(user_id UUID, project_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM projects
        WHERE id = project_id
        AND (
            student_id = user_id OR
            supervisor_id = user_id OR
            is_admin(user_id)
        )
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger function to prevent users from changing their own role or is_active
-- Note: This is enforced at the application level, but we add a trigger as backup
CREATE OR REPLACE FUNCTION prevent_user_role_change()
RETURNS TRIGGER AS $$
BEGIN
    -- Only check if the user is updating themselves (same id)
    IF NEW.id = OLD.id THEN
        -- Prevent role change for non-admin users
        IF OLD.role IS NOT NULL AND NEW.role != OLD.role THEN
            -- Allow if old role was admin (admins can change roles via service role)
            -- Otherwise, prevent the change
            IF OLD.role != 'admin' THEN
                RAISE EXCEPTION 'Users cannot change their own role. Only admins can change user roles.';
            END IF;
        END IF;
        
        -- Prevent is_active change (users cannot deactivate themselves)
        IF OLD.is_active IS NOT NULL AND NEW.is_active != OLD.is_active THEN
            -- Only allow if they're an admin (admins can change status via service role)
            IF OLD.role != 'admin' THEN
                RAISE EXCEPTION 'Users cannot change their own active status. Contact an administrator.';
            END IF;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to enforce role/is_active restrictions
DROP TRIGGER IF EXISTS prevent_user_role_change_trigger ON users;
CREATE TRIGGER prevent_user_role_change_trigger
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION prevent_user_role_change();

-- ============================================================================
-- PART 8: ADD MISSING COLUMNS (if needed)
-- ============================================================================

-- Add document_type and status columns if they don't exist
DO $$ 
BEGIN
    -- Add document_type column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'documents' AND column_name = 'document_type'
    ) THEN
        ALTER TABLE documents ADD COLUMN document_type VARCHAR(100);
    END IF;

    -- Add status column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'documents' AND column_name = 'status'
    ) THEN
        ALTER TABLE documents ADD COLUMN status VARCHAR(50) DEFAULT 'pending';
    END IF;

    -- Add feedback column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'documents' AND column_name = 'feedback'
    ) THEN
        ALTER TABLE documents ADD COLUMN feedback TEXT;
    END IF;

    -- Add reviewed_by column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'documents' AND column_name = 'reviewed_by'
    ) THEN
        ALTER TABLE documents ADD COLUMN reviewed_by UUID REFERENCES users(id);
    END IF;

    -- Add reviewed_at column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'documents' AND column_name = 'reviewed_at'
    ) THEN
        ALTER TABLE documents ADD COLUMN reviewed_at TIMESTAMP WITH TIME ZONE;
    END IF;

    -- Add updated_at column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'documents' AND column_name = 'updated_at'
    ) THEN
        ALTER TABLE documents ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;

    -- Add name column to milestones if it doesn't exist (some schemas use 'name' instead of 'title')
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'milestones' AND column_name = 'name'
    ) THEN
        -- Check if title exists, if so, we might want to keep both or rename
        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'milestones' AND column_name = 'title'
        ) THEN
            -- Add name as alias or keep title
            ALTER TABLE milestones ADD COLUMN name VARCHAR(255);
            -- Copy title to name
            UPDATE milestones SET name = title WHERE name IS NULL;
        ELSE
            ALTER TABLE milestones ADD COLUMN name VARCHAR(255) NOT NULL;
        END IF;
    END IF;

    -- Add completed column to milestones if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'milestones' AND column_name = 'completed'
    ) THEN
        ALTER TABLE milestones ADD COLUMN completed BOOLEAN DEFAULT false;
    END IF;
END $$;

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Verify RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('users', 'documents', 'projects', 'milestones');

-- Verify policies exist
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN ('users', 'documents', 'projects')
ORDER BY tablename, policyname;

-- ============================================================================
-- NOTES
-- ============================================================================

/*
IMPORTANT SETUP INSTRUCTIONS:

1. RUN THIS SCRIPT IN SUPABASE SQL EDITOR:
   - Go to Supabase Dashboard > SQL Editor
   - Paste this entire script
   - Click "Run"

2. CREATE STORAGE BUCKET:
   - Go to Supabase Dashboard > Storage
   - Click "New bucket"
   - Name: "documents"
   - Public: No (private bucket)
   - File size limit: 10MB (or as needed)
   - Allowed MIME types: application/pdf, application/msword, 
     application/vnd.openxmlformats-officedocument.wordprocessingml.document

3. CREATE STORAGE POLICIES:
   - Go to Supabase Dashboard > Storage > Policies
   - Select "documents" bucket
   - Create the 4 policies mentioned in PART 5 above
   - Use the Policy Definition SQL provided in comments

4. TEST THE SETUP:
   - Try creating a user as admin (should work)
   - Try uploading a document as student (should work)
   - Verify RLS policies are working correctly

5. SERVICE ROLE KEY:
   - Admin operations use service role key (bypasses RLS)
   - Regular authenticated operations use RLS policies
   - Both methods should work correctly

TROUBLESHOOTING:
- If admin can't create users: Check that service role key is set in .env
- If students can't upload: Check storage bucket exists and policies are set
- If RLS blocks operations: Verify policies are created and enabled
*/

