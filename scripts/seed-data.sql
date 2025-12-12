-- Seed data for A+ Creation platform - Sierra Leone Universities

-- Insert Sierra Leone universities
INSERT INTO universities (id, name, domain, settings) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'Central University', 'cu.sl', '{"academic_year": "2024-2025", "timezone": "Africa/Freetown"}'),
('550e8400-e29b-41d4-a716-446655440002', 'University of Sierra Leone', 'usl.edu.sl', '{"academic_year": "2024-2025", "timezone": "Africa/Freetown"}'),
('550e8400-e29b-41d4-a716-446655440003', 'Njala University', 'njala.edu.sl', '{"academic_year": "2024-2025", "timezone": "Africa/Freetown"}');

-- Insert sample users (passwords are hashed versions of 'password123')
INSERT INTO users (id, university_id, email, password_hash, first_name, last_name, role, department, student_id) VALUES
-- Central University Admin
('550e8400-e29b-41d4-a716-446655440010', '550e8400-e29b-41d4-a716-446655440001', 'admin@cu.sl', '$2b$10$rOzJqQqQqQqQqQqQqQqQqO', 'John', 'Admin', 'admin', 'Administration', NULL),

-- Central University Supervisors
('550e8400-e29b-41d4-a716-446655440011', '550e8400-e29b-41d4-a716-446655440001', 's.johnson@cu.sl', '$2b$10$rOzJqQqQqQqQqQqQqQqQqO', 'Sarah', 'Johnson', 'supervisor', 'Computer Science', NULL),
('550e8400-e29b-41d4-a716-446655440012', '550e8400-e29b-41d4-a716-446655440001', 'm.chen@cu.sl', '$2b$10$rOzJqQqQqQqQqQqQqQqQqO', 'Michael', 'Kamara', 'supervisor', 'Engineering', NULL),
('550e8400-e29b-41d4-a716-446655440013', '550e8400-e29b-41d4-a716-446655440001', 'e.bangura@cu.sl', '$2b$10$rOzJqQqQqQqQqQqQqQqQqO', 'Emily', 'Bangura', 'supervisor', 'Biology', NULL),

-- Central University Students
('550e8400-e29b-41d4-a716-446655440020', '550e8400-e29b-41d4-a716-446655440001', 'alice.smith@student.cu.sl', '$2b$10$rOzJqQqQqQqQqQqQqQqQqO', 'Alice', 'Koroma', 'student', 'Computer Science', 'CU2024001'),
('550e8400-e29b-41d4-a716-446655440021', '550e8400-e29b-41d4-a716-446655440001', 'bob.wilson@student.cu.sl', '$2b$10$rOzJqQqQqQqQqQqQqQqQqO', 'Bob', 'Sesay', 'student', 'Engineering', 'CU2024002'),
('550e8400-e29b-41d4-a716-446655440022', '550e8400-e29b-41d4-a716-446655440001', 'carol.davis@student.cu.sl', '$2b$10$rOzJqQqQqQqQqQqQqQqQqO', 'Carol', 'Turay', 'student', 'Biology', 'CU2024003');

-- Insert sample projects
INSERT INTO projects (id, university_id, student_id, supervisor_id, title, description, progress_percentage, start_date, expected_completion_date) VALUES
('550e8400-e29b-41d4-a716-446655440030', '550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440020', '550e8400-e29b-41d4-a716-446655440011', 'Machine Learning Applications in Sierra Leone Healthcare', 'Developing ML algorithms for early disease detection using medical imaging data in Sierra Leone healthcare system', 75, '2024-01-15', '2024-09-01'),
('550e8400-e29b-41d4-a716-446655440031', '550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440021', '550e8400-e29b-41d4-a716-446655440012', 'Digital Payment Security in West Africa', 'Comprehensive analysis of security vulnerabilities in mobile payment systems across West Africa', 45, '2024-01-20', '2024-08-30'),
('550e8400-e29b-41d4-a716-446655440032', '550e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440022', '550e8400-e29b-41d4-a716-446655440013', 'Sustainable Agriculture in Sierra Leone', 'Developing sustainable farming practices for improved crop yield in Sierra Leone', 90, '2024-01-10', '2024-07-15');

-- Insert sample milestones
INSERT INTO milestones (id, project_id, title, description, due_date, completed_date, status, progress_percentage) VALUES
-- Alice's project milestones
('550e8400-e29b-41d4-a716-446655440040', '550e8400-e29b-41d4-a716-446655440030', 'Literature Review', 'Comprehensive review of existing ML healthcare applications in West Africa', '2024-02-15', '2024-02-10', 'completed', 100),
('550e8400-e29b-41d4-a716-446655440041', '550e8400-e29b-41d4-a716-446655440030', 'Research Proposal', 'Detailed research proposal with methodology for Sierra Leone context', '2024-03-01', '2024-02-28', 'completed', 100),
('550e8400-e29b-41d4-a716-446655440042', '550e8400-e29b-41d4-a716-446655440030', 'Methodology Chapter', 'Complete methodology chapter with experimental design for local healthcare', '2024-04-15', NULL, 'in-progress', 80),
('550e8400-e29b-41d4-a716-446655440043', '550e8400-e29b-41d4-a716-446655440030', 'Data Collection', 'Collect and preprocess medical imaging datasets from Sierra Leone hospitals', '2024-05-30', NULL, 'pending', 0),

-- Bob's project milestones
('550e8400-e29b-41d4-a716-446655440050', '550e8400-e29b-41d4-a716-446655440031', 'Literature Review', 'Review of mobile payment security research in West Africa', '2024-02-20', '2024-02-25', 'completed', 100),
('550e8400-e29b-41d4-a716-446655440051', '550e8400-e29b-41d4-a716-446655440031', 'Security Analysis Framework', 'Develop framework for mobile payment security analysis', '2024-04-01', NULL, 'in-progress', 60),

-- Carol's project milestones
('550e8400-e29b-41d4-a716-446655440060', '550e8400-e29b-41d4-a716-446655440032', 'Agricultural Literature Review', 'Review of sustainable agriculture practices in Sierra Leone', '2024-02-01', '2024-01-28', 'completed', 100),
('550e8400-e29b-41d4-a716-446655440061', '550e8400-e29b-41d4-a716-446655440032', 'Framework Development', 'Develop comprehensive sustainable farming framework', '2024-05-01', NULL, 'in-progress', 95);

-- Insert sample documents
INSERT INTO documents (id, project_id, uploaded_by, title, file_name, file_path, file_size, mime_type, version) VALUES
('550e8400-e29b-41d4-a716-446655440070', '550e8400-e29b-41d4-a716-446655440030', '550e8400-e29b-41d4-a716-446655440020', 'Methodology Chapter v3.2', 'methodology_v3.2.pdf', '/documents/alice/methodology_v3.2.pdf', 2048576, 'application/pdf', '3.2'),
('550e8400-e29b-41d4-a716-446655440071', '550e8400-e29b-41d4-a716-446655440030', '550e8400-e29b-41d4-a716-446655440020', 'Literature Review v2.1', 'literature_review_v2.1.pdf', '/documents/alice/literature_review_v2.1.pdf', 1536000, 'application/pdf', '2.1'),
('550e8400-e29b-41d4-a716-446655440072', '550e8400-e29b-41d4-a716-446655440031', '550e8400-e29b-41d4-a716-446655440021', 'Security Analysis Draft', 'security_analysis_draft.pdf', '/documents/bob/security_analysis_draft.pdf', 1024000, 'application/pdf', '1.0');

-- Insert sample feedback
INSERT INTO feedback (id, project_id, document_id, supervisor_id, content, feedback_type, is_read) VALUES
('550e8400-e29b-41d4-a716-446655440080', '550e8400-e29b-41d4-a716-446655440030', '550e8400-e29b-41d4-a716-446655440070', '550e8400-e29b-41d4-a716-446655440011', 'Great progress on the methodology section. Consider adding more detail about data collection from Sierra Leone healthcare facilities. The experimental design is solid but could benefit from additional validation metrics specific to our local context.', 'revision', false),
('550e8400-e29b-41d4-a716-446655440081', '550e8400-e29b-41d4-a716-446655440030', '550e8400-e29b-41d4-a716-446655440071', '550e8400-e29b-41d4-a716-446655440011', 'Excellent coverage of recent papers on healthcare ML in West Africa. The synthesis is well done and shows good understanding of the regional context.', 'approval', true),
('550e8400-e29b-41d4-a716-446655440082', '550e8400-e29b-41d4-a716-446655440031', '550e8400-e29b-41d4-a716-446655440072', '550e8400-e29b-41d4-a716-446655440012', 'The mobile payment security analysis framework needs more depth. Please include more recent attack vectors and consider the specific challenges in West African mobile payment systems.', 'revision', false);

-- Insert sample meetings
INSERT INTO meetings (id, project_id, supervisor_id, student_id, title, description, scheduled_at, duration_minutes, location, meeting_type, status) VALUES
('550e8400-e29b-41d4-a716-446655440090', '550e8400-e29b-41d4-a716-446655440030', '550e8400-e29b-41d4-a716-446655440011', '550e8400-e29b-41d4-a716-446655440020', 'Progress Review', 'Monthly progress review and methodology discussion', '2024-04-05 14:00:00+00', 60, 'Office 204, Central University', 'progress-review', 'scheduled'),
('550e8400-e29b-41d4-a716-446655440091', '550e8400-e29b-41d4-a716-446655440031', '550e8400-e29b-41d4-a716-446655440012', '550e8400-e29b-41d4-a716-446655440021', 'Security Framework Discussion', 'Review mobile payment security analysis methodology', '2024-04-07 10:00:00+00', 90, 'Virtual Meeting', 'supervision', 'scheduled'),
('550e8400-e29b-41d4-a716-446655440092', '550e8400-e29b-41d4-a716-446655440032', '550e8400-e29b-41d4-a716-446655440013', '550e8400-e29b-41d4-a716-446655440022', 'Final Review', 'Final review of sustainable agriculture framework', '2024-04-10 15:00:00+00', 120, 'Conference Room A, Central University', 'final-review', 'scheduled');

-- Insert sample messages
INSERT INTO messages (id, project_id, sender_id, recipient_id, subject, content, is_read) VALUES
('550e8400-e29b-41d4-a716-446655440100', '550e8400-e29b-41d4-a716-446655440030', '550e8400-e29b-41d4-a716-446655440020', '550e8400-e29b-41d4-a716-446655440011', 'Question about methodology', 'Hi Dr. Johnson, I have a question about the validation approach for the ML model in the Sierra Leone healthcare context. Could we discuss this in our next meeting?', false),
('550e8400-e29b-41d4-a716-446655440101', '550e8400-e29b-41d4-a716-446655440031', '550e8400-e29b-41d4-a716-446655440012', '550e8400-e29b-41d4-a716-446655440021', 'Feedback on latest draft', 'Bob, I''ve reviewed your latest draft on mobile payment security. Please see my detailed comments in the feedback section. Let''s schedule a meeting to discuss the West African context revisions.', true);

-- Insert sample notifications
INSERT INTO notifications (id, user_id, title, content, notification_type, is_read) VALUES
('550e8400-e29b-41d4-a716-446655440110', '550e8400-e29b-41d4-a716-446655440020', 'New Feedback Available', 'Dr. Johnson has provided feedback on your Methodology Chapter', 'feedback', false),
('550e8400-e29b-41d4-a716-446655440111', '550e8400-e29b-41d4-a716-446655440020', 'Upcoming Meeting Reminder', 'You have a progress review meeting tomorrow at 2:00 PM at Central University', 'meeting', false),
('550e8400-e29b-41d4-a716-446655440112', '550e8400-e29b-41d4-a716-446655440021', 'Deadline Approaching', 'Your Security Analysis Framework is due in 7 days', 'deadline', false);
