-- ============================================================================
-- A+ Creation: Storage Bucket Policies
-- This script creates storage policies for the 'documents' bucket
-- Run this AFTER creating the storage bucket in Supabase Dashboard
-- ============================================================================

-- ============================================================================
-- IMPORTANT: Create the bucket first in Supabase Dashboard
-- ============================================================================
-- 1. Go to Supabase Dashboard > Storage
-- 2. Click "New bucket"
-- 3. Name: "documents"
-- 4. Public: No (private bucket)
-- 5. File size limit: 10485760 (10MB)
-- 6. Allowed MIME types: 
--    - application/pdf
--    - application/msword
--    - application/vnd.openxmlformats-officedocument.wordprocessingml.document
-- ============================================================================

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can upload documents to their projects" ON storage.objects;
DROP POLICY IF EXISTS "Users can view project documents" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their documents" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their documents" ON storage.objects;

-- ============================================================================
-- POLICY 1: Allow users to upload documents
-- ============================================================================
CREATE POLICY "Users can upload documents to their projects"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'documents'::text
  AND (
    -- Check if the folder name (project_id) matches a project the user has access to
    (storage.foldername(name))[1] IN (
      SELECT id::text FROM projects
      WHERE student_id = auth.uid() OR supervisor_id = auth.uid()
    )
    OR
    -- Admins can upload to any project
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
      AND users.is_active = true
    )
  )
);

-- ============================================================================
-- POLICY 2: Allow users to view documents from their projects
-- ============================================================================
CREATE POLICY "Users can view project documents"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'documents'::text
  AND (
    -- Check if the folder name (project_id) matches a project the user has access to
    (storage.foldername(name))[1] IN (
      SELECT id::text FROM projects
      WHERE student_id = auth.uid() OR supervisor_id = auth.uid()
    )
    OR
    -- Admins can view all documents
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
      AND users.is_active = true
    )
  )
);

-- ============================================================================
-- POLICY 3: Allow users to update their documents
-- ============================================================================
CREATE POLICY "Users can update their documents"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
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
WITH CHECK (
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
);

-- ============================================================================
-- POLICY 4: Allow users to delete their documents
-- ============================================================================
CREATE POLICY "Users can delete their documents"
ON storage.objects
FOR DELETE
TO authenticated
USING (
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
);

-- ============================================================================
-- VERIFICATION
-- ============================================================================

-- Verify storage policies exist
SELECT 
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'storage'
AND tablename = 'objects'
AND policyname LIKE '%documents%'
ORDER BY policyname;

-- ============================================================================
-- NOTES
-- ============================================================================

/*
FILE PATH STRUCTURE:
The storage policies assume files are stored with this structure:
  documents/{project_id}/{filename}

Example:
  documents/550e8400-e29b-41d4-a716-446655440001/methodology-chapter-v3.pdf

This matches the structure used in the upload API route.

ALTERNATIVE STRUCTURE:
If you want to use a different structure, update the policy conditions:
  - (storage.foldername(name))[1] = project_id (first folder level)
  - (storage.foldername(name))[2] = subfolder (second folder level, optional)

TESTING:
1. Upload a document as a student to their project
2. Try to access it as the student (should work)
3. Try to access it as the supervisor (should work)
4. Try to access it as another student (should fail)
5. Try to access it as admin (should work)
*/

