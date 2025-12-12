# Supabase SQL Setup Instructions

This guide will help you set up all the necessary SQL policies and storage configurations for the A+ Creation platform.

## Prerequisites

1. Access to Supabase Dashboard
2. Admin access to your Supabase project
3. Service Role Key available (for admin operations)

## Step-by-Step Setup

### Step 1: Run the Main RLS Setup Script

1. Open Supabase Dashboard
2. Go to **SQL Editor**
3. Open the file: `scripts/setup-admin-and-documents.sql`
4. Copy the entire contents
5. Paste into the SQL Editor
6. Click **Run** (or press Cmd/Ctrl + Enter)
7. Verify no errors occurred

**What this does:**
- Sets up RLS policies for users table (admin CRUD)
- Sets up RLS policies for documents table (student uploads)
- Adds missing columns to documents and milestones tables
- Creates helper functions

### Step 2: Create Storage Bucket

1. Go to **Storage** in Supabase Dashboard
2. Click **New bucket**
3. Configure:
   - **Name:** `documents`
   - **Public:** `No` (private bucket)
   - **File size limit:** `10485760` (10MB)
   - **Allowed MIME types:**
     - `application/pdf`
     - `application/msword`
     - `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
4. Click **Create bucket**

### Step 3: Set Up Storage Policies

1. Go to **Storage** > **Policies**
2. Select the `documents` bucket
3. Open the file: `scripts/storage-policies.sql`
4. Copy each policy one by one and create them:

**For each policy:**
1. Click **New Policy**
2. Choose **Custom policy**
3. Paste the policy SQL
4. Click **Review** then **Save policy**

**Policies to create:**
- `Users can upload documents to their projects` (INSERT)
- `Users can view project documents` (SELECT)
- `Users can update their documents` (UPDATE)
- `Users can delete their documents` (DELETE)

**OR** run the entire `storage-policies.sql` script in SQL Editor (faster method).

### Step 4: Verify Setup

Run these verification queries in SQL Editor:

```sql
-- Check RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('users', 'documents', 'projects', 'milestones');

-- Check policies exist
SELECT schemaname, tablename, policyname
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN ('users', 'documents', 'projects')
ORDER BY tablename, policyname;

-- Check storage policies
SELECT policyname, cmd
FROM pg_policies
WHERE schemaname = 'storage'
AND tablename = 'objects'
AND policyname LIKE '%documents%';
```

## Testing

### Test 1: Admin Can Create Users

1. Log in as admin
2. Go to Admin Dashboard > Users
3. Click "Add User"
4. Fill in the form and submit
5. **Expected:** User is created successfully

### Test 2: Student Can Upload Documents

1. Log in as student
2. Go to Student Dashboard > Documents
3. Click "Upload Document"
4. Select a file (PDF, DOC, or DOCX)
5. Fill in the form and submit
6. **Expected:** Document is uploaded successfully

### Test 3: Access Control

1. As Student A, upload a document
2. Log in as Student B
3. Try to access Student A's document
4. **Expected:** Access is denied (RLS blocks it)

## Troubleshooting

### Issue: Admin gets "Unauthorized" when creating users

**Solution:**
1. Check that `SUPABASE_SERVICE_ROLE_KEY` is set in `.env.local`
2. Verify the admin user has `role = 'admin'` in the `users` table
3. Check RLS policies are created correctly:
   ```sql
   SELECT * FROM pg_policies WHERE tablename = 'users';
   ```

### Issue: Student can't upload documents

**Solution:**
1. Verify storage bucket `documents` exists
2. Check storage policies are created:
   ```sql
   SELECT * FROM pg_policies 
   WHERE schemaname = 'storage' 
   AND tablename = 'objects';
   ```
3. Verify student has a project assigned
4. Check file size is under 10MB
5. Check file type is allowed (PDF, DOC, DOCX)

### Issue: RLS blocking legitimate access

**Solution:**
1. Verify user is authenticated: `SELECT auth.uid();`
2. Check user role in database:
   ```sql
   SELECT id, email, role, is_active 
   FROM users 
   WHERE id = auth.uid();
   ```
3. Verify project relationship:
   ```sql
   SELECT * FROM projects 
   WHERE student_id = auth.uid() 
   OR supervisor_id = auth.uid();
   ```

## File Structure

The storage policies assume this file structure:
```
documents/
  └── {project_id}/
      └── {filename}
```

Example:
```
documents/
  └── 550e8400-e29b-41d4-a716-446655440001/
      └── methodology-chapter-v3.pdf
```

## Security Notes

1. **Never disable RLS** in production
2. **Service Role Key** bypasses RLS - only use in server-side API routes
3. **Storage policies** work alongside RLS for file access
4. **Test thoroughly** with different user roles before deploying

## Additional Resources

- [Supabase RLS Documentation](https://supabase.com/docs/guides/auth/row-level-security)
- [Supabase Storage Documentation](https://supabase.com/docs/guides/storage)
- [RLS Verification Guide](./RLS_VERIFICATION.md)

