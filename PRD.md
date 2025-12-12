# Product Requirements Document (PRD)

# A+ Creation: Dissertation Supervision Platform

**Version:** 1.0  
**Last Updated:** December 10, 2025  
**Document Owner:** Product Team  
**Status:** Active Development

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Product Overview](#2-product-overview)
3. [Business Goals & Objectives](#3-business-goals--objectives)
4. [User Personas & Roles](#4-user-personas--roles)
5. [Feature Requirements](#5-feature-requirements)
6. [User Flows & Workflows](#6-user-flows--workflows)
7. [Technical Architecture](#7-technical-architecture)
8. [Security & Compliance](#8-security--compliance)
9. [Database Schema](#9-database-schema)
10. [API Specifications](#10-api-specifications)
11. [UI/UX Guidelines](#11-uiux-guidelines)
12. [Success Metrics & KPIs](#12-success-metrics--kpis)
13. [Timeline & Milestones](#13-timeline--milestones)
14. [Future Enhancements](#14-future-enhancements)
15. [Appendices](#15-appendices)

---

## 1. Executive Summary

### 1.1 Product Vision

A+ Creation is a comprehensive digital platform designed to modernize and streamline the dissertation supervision process in Sierra Leonean universities. The platform addresses the inefficiencies of manual paper-based systems by providing a centralized, role-based solution for managing undergraduate dissertation workflows.

### 1.2 Problem Statement

Current dissertation management processes in Sierra Leonean universities face:

- **Lack of Transparency:** Students and supervisors struggle to track progress and deadlines
- **Manual Inefficiencies:** Paper-based submissions lead to lost documents and delays
- **Communication Gaps:** No centralized communication channel between stakeholders
- **Administrative Burden:** Department heads manually track submissions, approvals, and assignments
- **No Version Control:** Difficulty managing document revisions and feedback history
- **Limited Accountability:** No systematic way to monitor supervisor-student interactions

### 1.3 Solution Overview

A+ Creation provides a Next.js 14-based web application with four distinct role-based interfaces (Admin, Department Head, Supervisor, Student) that manage the complete dissertation lifecycle from topic submission to final defense.

### 1.4 Target Universities (Phase 1)

- Central University
- Fourah Bay College
- Njala University
- IPAM (Institute of Public Administration and Management)

### 1.5 Key Differentiators

- ✅ **University-Specific Governance:** Academic year controls and workflows
- ✅ **Real-time Collaboration:** Live notifications and updates via Supabase Realtime
- ✅ **Document Version Control:** Complete audit trail of all document revisions
- ✅ **Granular RBAC:** Role-based access control with row-level security
- ✅ **Milestone Tracking:** Structured progress monitoring for students and supervisors
- ✅ **Mobile-Responsive:** Works seamlessly on desktop, tablet, and mobile devices

---

## 2. Product Overview

### 2.1 Product Description

A+ Creation is a full-stack web application that digitizes the undergraduate dissertation supervision process. It provides distinct interfaces for four user roles, each with tailored features to support their specific responsibilities in the academic workflow.

### 2.2 Core Functionalities

1. **User Authentication & Authorization**

   - University-specific login
   - Role-based access control (Admin, Department Head, Supervisor, Student)
   - Secure session management via Supabase Auth

2. **Academic Year Management**

   - Department heads control academic year activation
   - Workflow gates based on active academic year
   - Year-end transitions and archiving

3. **Topic Submission & Approval**

   - Students submit dissertation topics with descriptions
   - Department heads review and approve/reject topics
   - Supervisor assignment upon topic approval

4. **Dissertation Workflow**

   - Multi-stage submission: Proposal → Chapter 1-5 → Final Submission
   - Document versioning and feedback tracking
   - Milestone-based progress monitoring

5. **Communication & Notifications**

   - Real-time notification system
   - Meeting scheduling and reminders
   - Feedback and comment threads

6. **Reporting & Analytics**
   - Dashboard statistics for all roles
   - Progress tracking and completion rates
   - Export capabilities for administrative reporting

### 2.3 Platform Characteristics

- **Type:** Web Application (Progressive Web App capable)
- **Deployment Model:** Cloud-hosted (Vercel)
- **Architecture:** Serverless, JAMstack
- **Accessibility:** WCAG 2.1 AA compliant
- **Performance Target:** < 2s page load time, 95+ Lighthouse score

---

## 3. Business Goals & Objectives

### 3.1 Primary Goals

1. **Digitize Dissertation Management:** Replace paper-based processes with a digital workflow
2. **Improve Transparency:** Provide real-time visibility into dissertation progress for all stakeholders
3. **Enhance Efficiency:** Reduce administrative overhead by 60%
4. **Standardize Workflows:** Ensure consistent processes across universities and departments
5. **Improve Student Outcomes:** Increase on-time dissertation completion rates by 30%

### 3.2 Success Criteria

- ✅ 80% user adoption within 6 months of launch
- ✅ 50% reduction in average topic approval time
- ✅ 90% user satisfaction score
- ✅ 99.5% platform uptime
- ✅ Zero critical security incidents

### 3.3 Business Metrics

| Metric                    | Current (Manual) | Target (Digital) |
| ------------------------- | ---------------- | ---------------- |
| Topic Approval Time       | 4-6 weeks        | 1-2 weeks        |
| Document Turnaround       | 2-3 weeks        | 3-5 days         |
| Administrative Hours/Week | 20 hrs           | 8 hrs            |
| Student Satisfaction      | 60%              | 90%              |
| On-time Completion        | 65%              | 85%              |

---

## 4. User Personas & Roles

### 4.1 Role: Student

**Profile:**

- Age: 20-25 years old
- Academic Level: Final year undergraduate
- Tech Proficiency: Moderate
- Primary Device: Mobile (60%), Desktop (40%)

**Goals:**

- Submit dissertation topic and get approval quickly
- Receive timely feedback from supervisor
- Track dissertation progress and milestones
- Manage document versions and revisions
- Stay informed about deadlines and requirements

**Pain Points:**

- Unclear submission status in manual systems
- Difficulty accessing supervisor feedback
- Lost documents or version confusion
- Missed deadlines due to poor communication

**Key Features:**

- Topic submission form with validation
- Document upload with version control
- Real-time notification feed
- Milestone progress tracker
- Supervisor communication interface
- Meeting schedule view

---

### 4.2 Role: Supervisor

**Profile:**

- Age: 35-60 years old
- Position: Lecturer/Senior Lecturer
- Tech Proficiency: Moderate to Advanced
- Supervising Load: 5-15 students per year

**Goals:**

- Efficiently manage multiple student supervisees
- Provide structured feedback on submissions
- Track student progress across milestones
- Schedule and manage supervision meetings
- Identify at-risk students early

**Pain Points:**

- Managing multiple students with paper records
- Tracking which students need attention
- Coordinating meeting schedules
- Ensuring timely feedback delivery

**Key Features:**

- Student overview dashboard with progress indicators
- Document review interface with inline commenting
- Feedback submission forms
- Meeting scheduler
- Bulk notifications to students
- Progress reports and analytics

---

### 4.3 Role: Department Head

**Profile:**

- Age: 45-65 years old
- Position: Head of Department / Programme Coordinator
- Tech Proficiency: Moderate
- Management Scope: 50-200 students per academic year

**Goals:**

- Oversee entire dissertation process for the department
- Approve topic submissions and assign supervisors
- Monitor departmental progress and completion rates
- Ensure equitable supervisor workload distribution
- Generate reports for university administration

**Pain Points:**

- Manual topic review and approval bottlenecks
- Difficulty balancing supervisor assignments
- No visibility into departmental progress
- Time-consuming report generation

**Key Features:**

- Academic year activation control
- Topic approval interface with bulk actions
- Supervisor assignment workflow
- Departmental analytics dashboard
- Student progress monitoring
- Supervisor workload visualization
- Export and reporting tools

---

### 4.4 Role: Admin (System Administrator)

**Profile:**

- Age: 30-50 years old
- Position: IT Administrator / System Manager
- Tech Proficiency: Advanced
- Scope: Multi-university platform management

**Goals:**

- Manage user accounts across universities
- Monitor platform health and performance
- Configure system settings and permissions
- Ensure data integrity and security
- Provide technical support to users

**Pain Points:**

- Manual user provisioning delays onboarding
- Difficulty identifying and resolving system issues
- Complex permission management across roles

**Key Features:**

- User management dashboard (CRUD operations)
- Role assignment and permission controls
- System health monitoring
- Audit logs and activity tracking
- Configuration management
- Bulk user import/export
- Support ticket interface

---

## 5. Feature Requirements

### 5.1 Authentication & User Management

#### 5.1.1 User Registration

**Priority:** P0 (Critical)  
**Status:** ✅ Implemented

**Requirements:**

- Users select university from dropdown (Central University, Fourah Bay College, Njala University, IPAM)
- Users select role (Student, Supervisor, Department Head)
- Email validation with verification
- Password requirements: min 8 characters, 1 uppercase, 1 number, 1 special character
- Terms of service acceptance
- Automatic profile creation upon successful registration

**Acceptance Criteria:**

- [ ] User can successfully register with valid credentials
- [ ] Invalid inputs display appropriate error messages
- [ ] Email verification sent within 30 seconds
- [ ] User profile created in database with correct role and university association

#### 5.1.2 User Login

**Priority:** P0 (Critical)  
**Status:** ✅ Implemented

**Requirements:**

- Email and password authentication
- University selection persisted from registration
- "Remember me" functionality
- Password reset flow via email
- Session management with automatic timeout (24 hours)
- CSRF protection on all authenticated requests

**Acceptance Criteria:**

- [ ] Users can log in with valid credentials
- [ ] Invalid credentials show appropriate error message
- [ ] Session persists across browser tabs
- [ ] Users redirected to role-specific dashboard after login

#### 5.1.3 Role-Based Access Control (RBAC)

**Priority:** P0 (Critical)  
**Status:** ✅ Implemented

**Requirements:**

- Four distinct roles: `admin`, `department_head`, `supervisor`, `student`
- Role-specific route protection
- Database-level row-level security (RLS) policies
- Permission checks on all API endpoints
- Middleware-enforced access control

**RBAC Matrix:**

| Feature                | Student | Supervisor | Dept Head | Admin |
| ---------------------- | ------- | ---------- | --------- | ----- |
| View own profile       | ✅      | ✅         | ✅        | ✅    |
| Edit own profile       | ✅      | ✅         | ✅        | ✅    |
| Submit topic           | ✅      | ❌         | ❌        | ❌    |
| View assigned students | ❌      | ✅         | ✅        | ✅    |
| Approve topics         | ❌      | ❌         | ✅        | ❌    |
| Assign supervisors     | ❌      | ❌         | ✅        | ❌    |
| Upload documents       | ✅      | ❌         | ❌        | ❌    |
| Provide feedback       | ❌      | ✅         | ✅        | ❌    |
| Manage academic year   | ❌      | ❌         | ✅        | ❌    |
| Manage users           | ❌      | ❌         | ❌        | ✅    |
| View all data          | ❌      | ❌         | ❌        | ✅    |

---

### 5.2 Student Features

#### 5.2.1 Topic Submission

**Priority:** P0 (Critical)  
**Status:** ✅ Implemented

**Requirements:**

- Form fields:
  - Topic title (max 200 characters)
  - Description/abstract (max 1000 characters)
  - Proposed methodology (optional, max 500 characters)
  - Preferred supervisor (optional dropdown)
- Validation: Topic title must be unique within department and academic year
- Students can only submit one topic per academic year
- Topic submission only allowed during active academic year
- Auto-save draft functionality
- Submission confirmation email

**User Flow:**

1. Student navigates to "Submit Topic" page
2. Fills in required fields
3. Reviews submission preview
4. Clicks "Submit for Approval"
5. Receives confirmation message and email
6. Topic status set to "Pending Approval"

**Acceptance Criteria:**

- [ ] Form validates all required fields
- [ ] Duplicate topic titles are rejected
- [ ] Submission disabled if academic year is inactive
- [ ] Confirmation email sent within 1 minute
- [ ] Topic appears in Department Head's approval queue

#### 5.2.2 Document Upload & Versioning

**Priority:** P0 (Critical)  
**Status:** ✅ Implemented

**Requirements:**

- Supported document types: PDF, DOCX
- Maximum file size: 10MB per document
- Document categories:
  - Proposal
  - Chapter 1: Introduction
  - Chapter 2: Literature Review
  - Chapter 3: Methodology
  - Chapter 4: Results
  - Chapter 5: Discussion & Conclusion
  - Final Dissertation
- Version control: Each upload creates a new version
- Version metadata: timestamp, file size, uploader
- Download previous versions
- Supervisor comments attached to specific versions

**Acceptance Criteria:**

- [ ] File upload succeeds for supported formats
- [ ] Unsupported formats rejected with error message
- [ ] Each upload increments version number
- [ ] Students can view version history
- [ ] Supervisor feedback linked to specific version

#### 5.2.3 Progress Dashboard

**Priority:** P1 (High)  
**Status:** ✅ Implemented

**Requirements:**

- Visual progress tracker showing:
  - Topic submission status
  - Supervisor assignment
  - Proposal submission and approval
  - Chapter submissions (1-5)
  - Final submission status
- Milestone completion percentage
- Next action items (e.g., "Submit Chapter 2", "Address supervisor feedback")
- Recent notifications feed
- Upcoming deadlines widget
- Supervisor contact information

**Acceptance Criteria:**

- [ ] Progress tracker updates in real-time
- [ ] Completion percentage calculated correctly
- [ ] Next actions are contextually relevant
- [ ] Deadlines displayed with countdown

#### 5.2.4 Communication & Notifications

**Priority:** P1 (High)  
**Status:** ✅ Implemented

**Requirements:**

- Notification types:
  - Topic approval/rejection
  - Supervisor assignment
  - New feedback received
  - Upcoming meeting reminders
  - Deadline reminders
  - Document version approved
- Notification channels:
  - In-app notification center
  - Email notifications (configurable)
- Mark notifications as read/unread
- Notification preferences panel
- Direct messaging with supervisor

**Acceptance Criteria:**

- [ ] Notifications appear within 5 seconds of trigger event
- [ ] Email notifications sent within 2 minutes
- [ ] Users can toggle notification preferences
- [ ] Unread notification count visible in header

---

### 5.3 Supervisor Features

#### 5.3.1 Student Management Dashboard

**Priority:** P0 (Critical)  
**Status:** ✅ Implemented

**Requirements:**

- List view of all assigned students with:
  - Student name and ID
  - Project title
  - Current milestone
  - Progress percentage
  - Last activity date
  - Status indicator (on-track, at-risk, completed)
- Filter by:
  - Progress status
  - Academic year
  - Milestone stage
- Sort by name, progress, last activity
- Quick action buttons: View Details, Send Message, Schedule Meeting
- Search functionality

**Acceptance Criteria:**

- [ ] All assigned students visible in list
- [ ] Progress indicators update automatically
- [ ] Filters and sorting work correctly
- [ ] Quick actions navigate to appropriate interfaces

#### 5.3.2 Document Review & Feedback

**Priority:** P0 (Critical)  
**Status:** ✅ Implemented

**Requirements:**

- Document viewer (PDF/DOCX preview)
- Feedback form with:
  - Overall comments (rich text editor)
  - Rating/approval status (Approved, Needs Revision, Rejected)
  - Specific section comments (optional)
  - Suggested changes
- Feedback history view (all previous feedback for student)
- Turnaround time tracking
- Batch review capabilities for multiple students
- Download student document

**User Flow:**

1. Supervisor receives notification of new document submission
2. Navigates to "Pending Reviews" section
3. Opens document in viewer
4. Reads document and formulates feedback
5. Fills feedback form
6. Selects approval status
7. Submits feedback
8. Student receives notification

**Acceptance Criteria:**

- [ ] Documents render correctly in viewer
- [ ] Feedback form supports rich text formatting
- [ ] Feedback saved with timestamp
- [ ] Student notified within 5 seconds of feedback submission
- [ ] Feedback visible to student in their dashboard

#### 5.3.3 Meeting Scheduler

**Priority:** P1 (High)  
**Status:** 🚧 Partially Implemented

**Requirements:**

- Create meeting with:
  - Student selection (single or multiple)
  - Date and time
  - Duration
  - Meeting type (In-person, Virtual)
  - Virtual meeting link (if applicable)
  - Agenda/notes
- Calendar view (month, week, day)
- Meeting reminders (24 hours before, 1 hour before)
- Meeting notes/minutes documentation
- Recurring meeting support
- Timezone handling

**Acceptance Criteria:**

- [ ] Supervisor can create meetings for assigned students
- [ ] Students receive meeting invitation notification
- [ ] Calendar displays all scheduled meetings
- [ ] Reminders sent at specified intervals
- [ ] Meeting notes can be saved and shared

#### 5.3.4 Progress Reports

**Priority:** P2 (Medium)  
**Status:** 🔜 Planned

**Requirements:**

- Generate progress report for individual student
- Report includes:
  - Student information
  - Project title and description
  - Milestones completed
  - Feedback summary
  - Meeting attendance
  - Overall assessment
  - Recommendations
- Export as PDF
- Share report with Department Head
- Historical reports archive

**Acceptance Criteria:**

- [ ] Report generates with all required sections
- [ ] PDF export formatted correctly
- [ ] Department Head can view shared reports
- [ ] Historical reports accessible

---

### 5.4 Department Head Features

#### 5.4.1 Academic Year Management

**Priority:** P0 (Critical)  
**Status:** ✅ Implemented

**Requirements:**

- Create new academic year with:
  - Start date
  - End date
  - Academic year name (e.g., "2024/2025")
- Activate/deactivate academic years
- Only one active academic year per department at a time
- Workflow gating: Topic submissions only allowed during active year
- Academic year transition workflow
- Archive completed academic years

**Business Rules:**

- Activating a new year automatically deactivates the previous year
- Students cannot submit topics without an active academic year
- Archived data remains accessible for reporting

**Acceptance Criteria:**

- [ ] Department Head can create academic year
- [ ] Only one active year at a time
- [ ] Topic submissions blocked when no active year
- [ ] Year transition preserves historical data

#### 5.4.2 Topic Approval Workflow

**Priority:** P0 (Critical)  
**Status:** ✅ Implemented

**Requirements:**

- Queue view of all pending topic submissions
- Topic details display:
  - Student name and ID
  - Topic title
  - Description
  - Submission date
  - Student's preferred supervisor (if any)
- Actions:
  - Approve topic
  - Reject topic (with reason)
  - Request revisions
- Bulk actions: Approve/Reject multiple topics
- Filter by submission date, student, status
- Approval triggers supervisor assignment workflow

**User Flow:**

1. Student submits topic
2. Topic appears in Department Head's queue
3. Department Head reviews topic details
4. Department Head approves/rejects/requests revision
5. If approved, topic moves to supervisor assignment
6. Student notified of decision

**Acceptance Criteria:**

- [ ] All pending topics visible in queue
- [ ] Approval/rejection updates topic status immediately
- [ ] Rejection requires reason (min 20 characters)
- [ ] Approved topics move to assignment queue
- [ ] Student receives notification of decision

#### 5.4.3 Supervisor Assignment

**Priority:** P0 (Critical)  
**Status:** ✅ Implemented

**Requirements:**

- List of approved topics awaiting assignment
- Supervisor selection interface with:
  - List of eligible supervisors
  - Current workload indicator (number of students)
  - Subject area expertise tags
  - Availability status
- Assign supervisor to student/topic
- Respect maximum capacity per supervisor (configurable, default: 15)
- Assignment notification sent to both supervisor and student
- Reassignment capability (if needed)

**Business Rules:**

- Supervisors cannot exceed maximum student capacity
- Students automatically notified upon assignment
- Supervisor must accept/acknowledge assignment

**Acceptance Criteria:**

- [ ] Department Head can assign supervisor to approved topic
- [ ] Workload limits enforced
- [ ] Both parties notified within 1 minute
- [ ] Assignment recorded in database with timestamp

#### 5.4.4 Departmental Analytics Dashboard

**Priority:** P1 (High)  
**Status:** ✅ Implemented

**Requirements:**

- Key metrics display:
  - Total students in current academic year
  - Topics pending approval
  - Students without supervisors
  - Average progress percentage
  - On-track vs. at-risk students
  - Completion rate
- Visualizations:
  - Progress distribution chart
  - Supervisor workload bar chart
  - Submission timeline
  - Milestone completion funnel
- Filters: By academic year, supervisor, program
- Export dashboard as PDF report

**Acceptance Criteria:**

- [ ] All metrics calculated correctly
- [ ] Charts render responsively
- [ ] Filters update metrics dynamically
- [ ] PDF export includes all visible data

#### 5.4.5 Chapter Review & Approval

**Priority:** P1 (High)  
**Status:** 🚧 Partially Implemented

**Requirements:**

- Review final chapter submissions after supervisor approval
- Final approval gate before student proceeds to defense
- Ability to request additional revisions
- Bulk review for multiple chapters
- Approval workflow tracking

**Acceptance Criteria:**

- [ ] Department Head can view supervisor-approved chapters
- [ ] Approval/rejection updates student status
- [ ] Audit trail of all approvals maintained

---

### 5.5 Admin Features

#### 5.5.1 User Management

**Priority:** P0 (Critical)  
**Status:** ✅ Implemented

**Requirements:**

- User list with search and filters
- User details view showing:
  - Name, email, university, role
  - Account status (active, suspended, inactive)
  - Registration date
  - Last login
- Actions:
  - Create new user
  - Edit user details
  - Change user role
  - Suspend/activate account
  - Reset user password
  - Delete user (soft delete)
- Bulk user import via CSV
- Bulk user export

**Acceptance Criteria:**

- [ ] Admin can create users with all roles
- [ ] User edits saved successfully
- [ ] Account suspension prevents login
- [ ] CSV import validates data and provides error report
- [ ] Export includes all user fields

#### 5.5.2 System Configuration

**Priority:** P1 (High)  
**Status:** 🔜 Planned

**Requirements:**

- Configure platform settings:
  - Maximum file upload size
  - Supported document formats
  - Session timeout duration
  - Email notification settings
  - Rate limiting thresholds
  - Supervisor capacity limits
- Feature toggles (enable/disable features per university)
- Maintenance mode toggle

**Acceptance Criteria:**

- [ ] Settings changes applied immediately
- [ ] Feature toggles respected across platform
- [ ] Maintenance mode displays appropriate message to users

#### 5.5.3 Audit Logs & Monitoring

**Priority:** P1 (High)  
**Status:** 🚧 Partially Implemented

**Requirements:**

- Activity log showing:
  - User ID and name
  - Action performed
  - Timestamp
  - IP address
  - Affected resource
- Filter logs by user, action type, date range
- Export logs as CSV
- System health metrics:
  - Active users
  - API response times
  - Error rates
  - Database performance
- Integration with Sentry for error tracking

**Acceptance Criteria:**

- [ ] All critical actions logged
- [ ] Logs searchable and filterable
- [ ] System metrics updated in real-time
- [ ] Errors reported to Sentry

---

## 6. User Flows & Workflows

### 6.1 Complete Dissertation Workflow (Student Journey)

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          DISSERTATION LIFECYCLE                          │
└─────────────────────────────────────────────────────────────────────────┘

1. REGISTRATION & ONBOARDING
   ├─ Student registers account (selects university, role)
   ├─ Email verification
   ├─ First login → Profile setup
   └─ Dashboard tour (first-time users)

2. ACADEMIC YEAR ACTIVATION
   ├─ Department Head activates academic year
   └─ System enables topic submission

3. TOPIC SUBMISSION
   ├─ Student submits dissertation topic
   │  ├─ Title
   │  ├─ Description
   │  └─ Preferred supervisor (optional)
   ├─ System validates submission
   ├─ Confirmation email sent
   └─ Status: "Pending Approval"

4. TOPIC APPROVAL (Department Head)
   ├─ Department Head reviews topic
   ├─ Decision: Approve / Reject / Request Revision
   │  ├─ If Rejected → Student notified → Returns to Step 3
   │  └─ If Approved → Proceed to Step 5
   └─ Status: "Approved" or "Rejected"

5. SUPERVISOR ASSIGNMENT
   ├─ Department Head assigns supervisor
   ├─ Supervisor notified
   ├─ Student notified
   └─ Status: "Supervisor Assigned"

6. PROPOSAL STAGE
   ├─ Student uploads proposal document
   ├─ Supervisor receives notification
   ├─ Supervisor reviews and provides feedback
   │  ├─ Approved → Proceed to Step 7
   │  └─ Needs Revision → Student revises → Re-upload
   └─ Status: "Proposal Approved"

7. CHAPTER 1: INTRODUCTION
   ├─ Student uploads Chapter 1
   ├─ Supervisor reviews
   ├─ Feedback provided
   └─ Status: "Chapter 1 Approved"

8. CHAPTER 2: LITERATURE REVIEW
   ├─ Student uploads Chapter 2
   ├─ Supervisor reviews
   ├─ Feedback provided
   └─ Status: "Chapter 2 Approved"

9. CHAPTER 3: METHODOLOGY
   ├─ Student uploads Chapter 3
   ├─ Supervisor reviews
   ├─ Feedback provided
   └─ Status: "Chapter 3 Approved"

10. CHAPTER 4: RESULTS
    ├─ Student uploads Chapter 4
    ├─ Supervisor reviews
    ├─ Feedback provided
    └─ Status: "Chapter 4 Approved"

11. CHAPTER 5: DISCUSSION & CONCLUSION
    ├─ Student uploads Chapter 5
    ├─ Supervisor reviews
    ├─ Feedback provided
    └─ Status: "Chapter 5 Approved"

12. FINAL SUBMISSION
    ├─ Student uploads complete dissertation
    ├─ Supervisor final review
    ├─ Department Head final approval
    └─ Status: "Final Submission Approved"

13. DEFENSE PREPARATION
    ├─ Defense date scheduled
    ├─ Panel assigned
    └─ Student prepares presentation

14. DEFENSE & COMPLETION
    ├─ Oral defense conducted
    ├─ Results recorded
    └─ Status: "Completed"

```

### 6.2 Department Head: Academic Year Setup Flow

```
START
  │
  ├─ Navigate to "Academic Year" section
  │
  ├─ Click "Create New Academic Year"
  │
  ├─ Fill form:
  │  ├─ Academic Year Name (e.g., "2024/2025")
  │  ├─ Start Date
  │  └─ End Date
  │
  ├─ Submit form
  │
  ├─ System validates dates (end date > start date)
  │
  ├─ Academic year created (status: inactive)
  │
  ├─ Click "Activate Academic Year"
  │
  ├─ System deactivates previous active year
  │
  ├─ Current year set to "active"
  │
  └─ Notification: "Academic year activated. Students can now submit topics."
END
```

### 6.3 Supervisor: Document Review Flow

```
START
  │
  ├─ Notification: "New document submitted by [Student Name]"
  │
  ├─ Navigate to "Pending Reviews" dashboard
  │
  ├─ Click student row to view submission
  │
  ├─ Document viewer loads PDF/DOCX
  │
  ├─ Supervisor reads document
  │
  ├─ Click "Provide Feedback" button
  │
  ├─ Feedback form opens:
  │  ├─ Overall Comments (rich text)
  │  ├─ Specific Section Feedback (optional)
  │  ├─ Rating: [Approved / Needs Revision / Rejected]
  │  └─ Suggested Changes
  │
  ├─ Submit feedback
  │
  ├─ System saves feedback with timestamp
  │
  ├─ Student receives notification
  │
  ├─ If "Approved":
  │  └─ Milestone marked complete
  │
  ├─ If "Needs Revision":
  │  └─ Document status: "Revision Required"
  │
  └─ If "Rejected":
     └─ Student must resubmit completely new version
END
```

### 6.4 Admin: User Creation Flow

```
START
  │
  ├─ Navigate to "User Management" section
  │
  ├─ Click "Create New User"
  │
  ├─ Fill form:
  │  ├─ Full Name
  │  ├─ Email
  │  ├─ University (dropdown)
  │  ├─ Role (dropdown)
  │  └─ Department (if applicable)
  │
  ├─ Submit form
  │
  ├─ System validates:
  │  ├─ Email format
  │  ├─ Email uniqueness
  │  └─ Required fields
  │
  ├─ If validation passes:
  │  ├─ User account created
  │  ├─ Temporary password generated
  │  ├─ Welcome email sent with credentials
  │  └─ User appears in user list
  │
  └─ If validation fails:
     └─ Error messages displayed
END
```

---

## 7. Technical Architecture

### 7.1 System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              CLIENT LAYER                                │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │              Next.js 14 (React 18) - App Router                  │  │
│  │  ┌────────────┬────────────┬────────────┬──────────────────┐   │  │
│  │  │   Admin    │  Dept Head │ Supervisor │     Student      │   │  │
│  │  │  Dashboard │  Dashboard │  Dashboard │    Dashboard     │   │  │
│  │  └────────────┴────────────┴────────────┴──────────────────┘   │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                           │
│  UI Components: shadcn/ui (Radix UI) + Tailwind CSS                     │
│  State Management: React Hooks, Context API                              │
│  Client-side Routing: Next.js App Router                                │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ HTTPS
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                           APPLICATION LAYER                              │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                 Next.js API Routes (Serverless)                  │  │
│  │  ┌────────────┬─────────────┬──────────────┬──────────────────┐ │  │
│  │  │   Auth API │  Users API  │  Topics API  │  Documents API   │ │  │
│  │  ├────────────┼─────────────┼──────────────┼──────────────────┤ │  │
│  │  │ Feedback   │ Milestones  │ Notifications│  Meetings API    │ │  │
│  │  └────────────┴─────────────┴──────────────┴──────────────────┘ │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                           │
│  Middleware: RBAC, CSRF Protection, Rate Limiting, Input Validation     │
│  Business Logic: Workflow Management, Notifications, Access Control     │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ API Calls
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                          BACKEND-AS-A-SERVICE                            │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                          Supabase                                 │  │
│  │  ┌────────────┬─────────────┬──────────────┬──────────────────┐ │  │
│  │  │ PostgreSQL │    Auth     │   Storage    │     Realtime     │ │  │
│  │  │  Database  │  (JWT-based)│ (Documents)  │  (WebSockets)    │ │  │
│  │  └────────────┴─────────────┴──────────────┴──────────────────┘ │  │
│  │                                                                   │  │
│  │  Features:                                                        │  │
│  │  - Row-Level Security (RLS)                                      │  │
│  │  - Real-time subscriptions                                       │  │
│  │  - File storage with CDN                                         │  │
│  │  - Database functions & triggers                                 │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                          EXTERNAL SERVICES                               │
│  ┌──────────────┬─────────────┬──────────────┬──────────────────────┐  │
│  │    Sentry    │   Vercel    │ Upstash Redis│   Email Service      │  │
│  │ (Error Track)│  (Hosting)  │(Rate Limiting)│  (SendGrid/Resend) │  │
│  └──────────────┴─────────────┴──────────────┴──────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

### 7.2 Technology Stack

#### 7.2.1 Frontend Technologies

| Technology       | Version | Purpose                                    |
| ---------------- | ------- | ------------------------------------------ |
| **Next.js**      | 14.x    | Full-stack React framework with App Router |
| **React**        | 18.x    | UI component library                       |
| **TypeScript**   | 5.x     | Type-safe JavaScript                       |
| **Tailwind CSS** | 3.x     | Utility-first CSS framework                |
| **shadcn/ui**    | Latest  | Component library (Radix UI based)         |
| **Radix UI**     | Latest  | Unstyled, accessible UI primitives         |
| **Lucide React** | Latest  | Icon library                               |
| **date-fns**     | 2.x     | Date formatting and manipulation           |
| **Zod**          | 3.x     | Schema validation                          |
| **DOMPurify**    | 3.x     | XSS sanitization                           |

#### 7.2.2 Backend Technologies

| Technology             | Version | Purpose                                                    |
| ---------------------- | ------- | ---------------------------------------------------------- |
| **Supabase**           | Latest  | Backend-as-a-Service (PostgreSQL, Auth, Storage, Realtime) |
| **PostgreSQL**         | 15.x    | Relational database (via Supabase)                         |
| **Supabase Auth**      | Latest  | JWT-based authentication                                   |
| **Supabase Storage**   | Latest  | File storage with CDN                                      |
| **Supabase Realtime**  | Latest  | WebSocket-based real-time subscriptions                    |
| **Row-Level Security** | -       | Database-level access control                              |
| **Upstash Redis**      | Latest  | Serverless Redis for rate limiting                         |

#### 7.2.3 Security & Monitoring

| Technology             | Purpose                               |
| ---------------------- | ------------------------------------- |
| **Helmet.js**          | Security headers                      |
| **CSRF Tokens**        | Cross-site request forgery protection |
| **Rate Limiting**      | API abuse prevention (Upstash Redis)  |
| **Sentry**             | Error tracking and monitoring         |
| **Input Validation**   | Zod schemas for all inputs            |
| **Input Sanitization** | DOMPurify for XSS prevention          |

#### 7.2.4 Development & Testing

| Technology                | Purpose                         |
| ------------------------- | ------------------------------- |
| **Jest**                  | Unit and integration testing    |
| **React Testing Library** | Component testing               |
| **ESLint**                | Code linting                    |
| **Prettier**              | Code formatting                 |
| **Husky**                 | Git hooks for pre-commit checks |

#### 7.2.5 Deployment & Infrastructure

| Technology           | Purpose                           |
| -------------------- | --------------------------------- |
| **Vercel**           | Serverless hosting and deployment |
| **Vercel Analytics** | Performance monitoring            |
| **GitHub Actions**   | CI/CD pipeline                    |
| **Docker**           | Containerization (optional)       |

### 7.3 Data Flow Architecture

#### 7.3.1 Authentication Flow

```
1. User enters credentials on login page
2. Client sends POST request to /api/auth/login
3. Next.js API route validates input (Zod)
4. API calls Supabase Auth: supabase.auth.signInWithPassword()
5. Supabase validates credentials and returns JWT
6. JWT stored in HTTP-only cookie
7. Client receives session data
8. Middleware checks JWT on subsequent requests
9. User redirected to role-specific dashboard
```

#### 7.3.2 Document Upload Flow

```
1. Student selects file in upload form
2. Client validates file (type, size)
3. Client sends file to /api/documents/upload
4. API validates user permissions (RBAC)
5. API uploads file to Supabase Storage
6. API creates document record in documents table
7. API creates notification for supervisor
8. Supabase Realtime broadcasts notification
9. Supervisor dashboard updates in real-time
10. Client receives success confirmation
```

#### 7.3.3 Real-time Notification Flow

```
1. Event occurs (e.g., topic approval)
2. Server creates notification record in database
3. PostgreSQL trigger fires
4. Supabase Realtime detects database change
5. WebSocket message sent to subscribed clients
6. Client receives notification via subscription
7. Notification appears in UI immediately
8. Unread count incremented
```

### 7.4 Database Design Principles

- **Normalization:** 3NF compliance to reduce redundancy
- **Row-Level Security:** All tables have RLS policies
- **Soft Deletes:** Use `deleted_at` instead of hard deletes
- **Audit Trails:** All tables have `created_at` and `updated_at`
- **Foreign Keys:** Enforced referential integrity
- **Indexes:** Optimized for common query patterns
- **Triggers:** Automated notifications and status updates

### 7.5 API Design Principles

- **RESTful:** Standard HTTP methods (GET, POST, PUT, DELETE)
- **Versioning:** `/api/v1/` prefix for future compatibility
- **Consistent Response Format:**
  ```json
  {
    "success": true,
    "data": {},
    "message": "Operation successful",
    "error": null
  }
  ```
- **Error Handling:** Standardized error codes and messages
- **Rate Limiting:** 100 requests per 15 minutes per user
- **Pagination:** Cursor-based pagination for large datasets
- **Filtering & Sorting:** Query parameters for flexible data retrieval

---

## 8. Security & Compliance

### 8.1 Authentication & Authorization

#### 8.1.1 Authentication Mechanisms

- **Primary:** Email/Password with JWT
- **Session Management:** HTTP-only cookies, 24-hour expiration
- **Password Requirements:**
  - Minimum 8 characters
  - At least 1 uppercase letter
  - At least 1 lowercase letter
  - At least 1 number
  - At least 1 special character
- **Password Reset:** Secure token-based flow via email
- **Email Verification:** Required before full account activation
- **Multi-Factor Authentication (MFA):** 🔜 Planned for Phase 2

#### 8.1.2 Authorization (RBAC)

- **Enforcement Layers:**
  1. Client-side route guards (UX)
  2. Next.js middleware (server-side)
  3. API route permission checks
  4. Database Row-Level Security (RLS)
- **Permission Model:** Role-based with resource-level granularity
- **Default Deny:** Users have no permissions by default

### 8.2 Data Security

#### 8.2.1 Data Encryption

- **In Transit:** TLS 1.3 for all HTTPS connections
- **At Rest:** AES-256 encryption (Supabase default)
- **Sensitive Fields:** Additional field-level encryption for PII (planned)

#### 8.2.2 Data Privacy

- **GDPR Compliance:** Data minimization, right to erasure
- **Data Retention:** Configurable per university requirements
- **Anonymization:** Personal data anonymized after 7 years
- **Data Export:** Users can request full data export

### 8.3 Application Security

#### 8.3.1 Input Validation & Sanitization

- **Server-side Validation:** Zod schemas on all API inputs
- **Client-side Validation:** Form validation for UX
- **XSS Prevention:** DOMPurify sanitizes all user-generated content
- **SQL Injection Prevention:** Parameterized queries (Supabase)
- **File Upload Validation:**
  - Whitelist allowed file types
  - Magic number verification (not just extension)
  - File size limits enforced
  - Virus scanning (planned)

#### 8.3.2 CSRF Protection

- **Mechanism:** Synchronizer token pattern
- **Implementation:** Custom middleware generates and validates tokens
- **Cookie Settings:** SameSite=Strict, Secure, HTTP-only

#### 8.3.3 Rate Limiting

- **Global Limits:** 1000 requests/hour per IP
- **Auth Endpoints:** 5 requests/15 minutes (login, password reset)
- **API Endpoints:** 100 requests/15 minutes per authenticated user
- **Implementation:** Upstash Redis with sliding window algorithm

#### 8.3.4 Security Headers

```
Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Strict-Transport-Security: max-age=31536000; includeSubDomains
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: geolocation=(), microphone=(), camera=()
```

### 8.4 File Storage Security

- **Access Control:** Signed URLs with expiration (15 minutes)
- **Bucket Policies:** Private buckets, no public access
- **File Scanning:** Antivirus scanning on upload (planned)
- **Size Limits:** 10MB per file
- **Format Restrictions:** PDF, DOCX only

### 8.5 Monitoring & Incident Response

#### 8.5.1 Monitoring

- **Error Tracking:** Sentry captures all application errors
- **Audit Logging:** All critical actions logged with user/timestamp
- **Access Logs:** Failed login attempts, suspicious activity
- **Performance Monitoring:** Vercel Analytics, Sentry Performance

#### 8.5.2 Incident Response Plan

1. **Detection:** Automated alerts for suspicious activity
2. **Triage:** Security team assesses severity
3. **Containment:** Affected accounts/features disabled if necessary
4. **Investigation:** Root cause analysis
5. **Remediation:** Patches deployed, vulnerabilities closed
6. **Communication:** Users notified within 72 hours if data breach
7. **Post-Mortem:** Document lessons learned

### 8.6 Compliance Requirements

#### 8.6.1 Data Protection

- ✅ GDPR-compliant data handling
- ✅ User consent management
- ✅ Right to access personal data
- ✅ Right to deletion (soft delete)
- ✅ Data portability (export)

#### 8.6.2 Accessibility

- ✅ WCAG 2.1 AA compliance target
- ✅ Keyboard navigation support
- ✅ Screen reader compatibility
- ✅ Sufficient color contrast ratios

#### 8.6.3 University-Specific Compliance

- Academic integrity policies
- Student data protection regulations (FERPA-equivalent)
- Institutional review board (IRB) guidelines

---

## 9. Database Schema

### 9.1 Entity Relationship Diagram (ERD)

```
┌─────────────────┐
│  universities   │
├─────────────────┤
│ id (PK)         │
│ name            │
│ slug            │
│ created_at      │
└────────┬────────┘
         │
         │ 1:N
         ▼
┌─────────────────┐         ┌──────────────────┐
│  departments    │         │   academic_years │
├─────────────────┤         ├──────────────────┤
│ id (PK)         │         │ id (PK)          │
│ university_id FK│         │ department_id FK │◄───┐
│ name            │         │ name             │    │
│ code            │         │ start_date       │    │
│ created_at      │         │ end_date         │    │
└────────┬────────┘         │ is_active        │    │
         │                  │ created_at       │    │
         │                  └──────────────────┘    │
         │ 1:N                                       │
         ▼                                           │
┌─────────────────┐                                 │
│     users       │                                 │
├─────────────────┤                                 │
│ id (PK)         │                                 │
│ email (unique)  │                                 │
│ full_name       │                                 │
│ university_id FK│                                 │
│ department_id FK│─────────────────────────────────┘
│ role (enum)     │
│ created_at      │
│ updated_at      │
│ last_login_at   │
│ is_active       │
│ deleted_at      │
└────────┬────────┘
         │
         │ 1:N
         ▼
┌─────────────────────────┐
│    dissertation_topics  │
├─────────────────────────┤
│ id (PK)                 │
│ student_id (FK users)   │───┐
│ title                   │   │
│ description             │   │
│ status (enum)           │   │
│ academic_year_id FK     │   │
│ submitted_at            │   │
│ approved_at             │   │
│ approved_by FK          │   │
│ rejection_reason        │   │
└────────┬────────────────┘   │
         │                     │
         │ 1:N                 │
         ▼                     │
┌──────────────────────────┐  │
│  supervisor_assignments  │  │
├──────────────────────────┤  │
│ id (PK)                  │  │
│ topic_id FK              │  │
│ supervisor_id FK (users) │◄─┤
│ assigned_at              │  │
│ assigned_by FK           │  │
└──────────────────────────┘  │
                               │
         ┌─────────────────────┘
         │
         │ 1:N
         ▼
┌─────────────────────────┐
│      documents          │
├─────────────────────────┤
│ id (PK)                 │
│ topic_id FK             │
│ student_id FK           │
│ document_type (enum)    │
│ file_path               │
│ file_name               │
│ file_size               │
│ version_number          │
│ status (enum)           │
│ uploaded_at             │
└────────┬────────────────┘
         │
         │ 1:N
         ▼
┌─────────────────────────┐
│       feedback          │
├─────────────────────────┤
│ id (PK)                 │
│ document_id FK          │
│ supervisor_id FK        │
│ comments (text)         │
│ rating (enum)           │
│ submitted_at            │
└─────────────────────────┘

┌─────────────────────────┐
│      milestones         │
├─────────────────────────┤
│ id (PK)                 │
│ topic_id FK             │
│ milestone_type (enum)   │
│ status (enum)           │
│ due_date                │
│ completed_at            │
│ created_at              │
└─────────────────────────┘

┌─────────────────────────┐
│     notifications       │
├─────────────────────────┤
│ id (PK)                 │
│ user_id FK              │
│ type (enum)             │
│ title                   │
│ message                 │
│ is_read                 │
│ related_entity_type     │
│ related_entity_id       │
│ created_at              │
└─────────────────────────┘

┌─────────────────────────┐
│       meetings          │
├─────────────────────────┤
│ id (PK)                 │
│ supervisor_id FK        │
│ student_id FK           │
│ scheduled_at            │
│ duration_minutes        │
│ meeting_type (enum)     │
│ location                │
│ agenda                  │
│ notes                   │
│ status (enum)           │
│ created_at              │
└─────────────────────────┘

┌─────────────────────────┐
│      audit_logs         │
├─────────────────────────┤
│ id (PK)                 │
│ user_id FK              │
│ action                  │
│ entity_type             │
│ entity_id               │
│ old_value               │
│ new_value               │
│ ip_address              │
│ user_agent              │
│ created_at              │
└─────────────────────────┘
```

### 9.2 Table Definitions

#### 9.2.1 universities

```sql
CREATE TABLE universities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(100) NOT NULL UNIQUE,
  logo_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 9.2.2 departments

```sql
CREATE TABLE departments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  university_id UUID NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(20) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(university_id, code)
);
```

#### 9.2.3 users

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) NOT NULL UNIQUE,
  full_name VARCHAR(255) NOT NULL,
  university_id UUID NOT NULL REFERENCES universities(id),
  department_id UUID REFERENCES departments(id),
  role VARCHAR(50) NOT NULL CHECK (role IN ('admin', 'department_head', 'supervisor', 'student')),
  student_id VARCHAR(50), -- For students
  profile_image_url TEXT,
  is_active BOOLEAN DEFAULT true,
  last_login_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_university ON users(university_id);
```

#### 9.2.4 academic_years

```sql
CREATE TABLE academic_years (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  department_id UUID NOT NULL REFERENCES departments(id),
  name VARCHAR(50) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_active BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(department_id, name),
  CHECK (end_date > start_date)
);

CREATE INDEX idx_academic_years_active ON academic_years(department_id, is_active);
```

#### 9.2.5 dissertation_topics

```sql
CREATE TABLE dissertation_topics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES users(id),
  academic_year_id UUID NOT NULL REFERENCES academic_years(id),
  title VARCHAR(500) NOT NULL,
  description TEXT NOT NULL,
  methodology TEXT,
  preferred_supervisor_id UUID REFERENCES users(id),
  status VARCHAR(50) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('draft', 'pending', 'approved', 'rejected', 'revision_requested')),
  submitted_at TIMESTAMP WITH TIME ZONE,
  approved_at TIMESTAMP WITH TIME ZONE,
  approved_by UUID REFERENCES users(id),
  rejection_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(student_id, academic_year_id)
);

CREATE INDEX idx_topics_student ON dissertation_topics(student_id);
CREATE INDEX idx_topics_status ON dissertation_topics(status);
CREATE INDEX idx_topics_academic_year ON dissertation_topics(academic_year_id);
```

#### 9.2.6 supervisor_assignments

```sql
CREATE TABLE supervisor_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  topic_id UUID NOT NULL REFERENCES dissertation_topics(id) ON DELETE CASCADE,
  supervisor_id UUID NOT NULL REFERENCES users(id),
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  assigned_by UUID NOT NULL REFERENCES users(id),
  status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'reassigned', 'completed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(topic_id, status) WHERE status = 'active'
);

CREATE INDEX idx_assignments_supervisor ON supervisor_assignments(supervisor_id, status);
CREATE INDEX idx_assignments_topic ON supervisor_assignments(topic_id);
```

#### 9.2.7 documents

```sql
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  topic_id UUID NOT NULL REFERENCES dissertation_topics(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES users(id),
  document_type VARCHAR(50) NOT NULL
    CHECK (document_type IN ('proposal', 'chapter_1', 'chapter_2', 'chapter_3', 'chapter_4', 'chapter_5', 'final_dissertation')),
  file_path TEXT NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_size INTEGER NOT NULL,
  version_number INTEGER NOT NULL DEFAULT 1,
  status VARCHAR(50) DEFAULT 'submitted'
    CHECK (status IN ('submitted', 'under_review', 'approved', 'revision_required', 'rejected')),
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(topic_id, document_type, version_number)
);

CREATE INDEX idx_documents_topic ON documents(topic_id);
CREATE INDEX idx_documents_student ON documents(student_id);
CREATE INDEX idx_documents_status ON documents(status);
```

#### 9.2.8 feedback

```sql
CREATE TABLE feedback (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  supervisor_id UUID NOT NULL REFERENCES users(id),
  comments TEXT NOT NULL,
  rating VARCHAR(50) CHECK (rating IN ('approved', 'needs_revision', 'rejected')),
  specific_feedback JSONB,
  submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_feedback_document ON feedback(document_id);
CREATE INDEX idx_feedback_supervisor ON feedback(supervisor_id);
```

#### 9.2.9 milestones

```sql
CREATE TABLE milestones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  topic_id UUID NOT NULL REFERENCES dissertation_topics(id) ON DELETE CASCADE,
  milestone_type VARCHAR(50) NOT NULL
    CHECK (milestone_type IN ('topic_submission', 'topic_approval', 'supervisor_assigned', 'proposal', 'chapter_1', 'chapter_2', 'chapter_3', 'chapter_4', 'chapter_5', 'final_submission', 'defense')),
  status VARCHAR(50) DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_progress', 'completed', 'skipped')),
  due_date DATE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_milestones_topic ON milestones(topic_id);
CREATE INDEX idx_milestones_status ON milestones(status);
```

#### 9.2.10 notifications

```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(100) NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  related_entity_type VARCHAR(50),
  related_entity_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);
CREATE INDEX idx_notifications_created ON notifications(created_at DESC);
```

#### 9.2.11 meetings

```sql
CREATE TABLE meetings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  supervisor_id UUID NOT NULL REFERENCES users(id),
  student_id UUID NOT NULL REFERENCES users(id),
  scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
  duration_minutes INTEGER DEFAULT 60,
  meeting_type VARCHAR(50) CHECK (meeting_type IN ('in_person', 'virtual')),
  location TEXT,
  virtual_link TEXT,
  agenda TEXT,
  notes TEXT,
  status VARCHAR(50) DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'completed', 'cancelled', 'rescheduled')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_meetings_supervisor ON meetings(supervisor_id);
CREATE INDEX idx_meetings_student ON meetings(student_id);
CREATE INDEX idx_meetings_scheduled ON meetings(scheduled_at);
```

#### 9.2.12 audit_logs

```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id UUID,
  old_value JSONB,
  new_value JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);
```

### 9.3 Row-Level Security (RLS) Policies

#### Example: dissertation_topics RLS

```sql
-- Students can only view their own topics
CREATE POLICY "Students can view own topics"
  ON dissertation_topics FOR SELECT
  USING (auth.uid() = student_id);

-- Department heads can view all topics in their department
CREATE POLICY "Dept heads view department topics"
  ON dissertation_topics FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = auth.uid()
      AND u.role = 'department_head'
      AND u.department_id = (
        SELECT department_id FROM users WHERE id = student_id
      )
    )
  );

-- Supervisors can view topics they're assigned to
CREATE POLICY "Supervisors view assigned topics"
  ON dissertation_topics FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM supervisor_assignments sa
      WHERE sa.topic_id = id
      AND sa.supervisor_id = auth.uid()
      AND sa.status = 'active'
    )
  );

-- Admins can view all topics
CREATE POLICY "Admins view all topics"
  ON dissertation_topics FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid()
      AND role = 'admin'
    )
  );
```

---

## 10. API Specifications

### 10.1 Authentication Endpoints

#### POST /api/auth/register

**Description:** Register a new user account

**Request Body:**

```json
{
  "email": "john.doe@example.com",
  "password": "SecurePass123!",
  "full_name": "John Doe",
  "university": "central-university",
  "role": "student",
  "student_id": "CS2024001" // Required for students
}
```

**Response (201 Created):**

```json
{
  "success": true,
  "message": "Registration successful. Please check your email for verification.",
  "data": {
    "user": {
      "id": "uuid",
      "email": "john.doe@example.com",
      "full_name": "John Doe",
      "role": "student",
      "university": "central-university"
    }
  }
}
```

**Error Responses:**

- 400: Invalid input data
- 409: Email already exists
- 500: Server error

---

#### POST /api/auth/login

**Description:** Authenticate user and create session

**Request Body:**

```json
{
  "email": "john.doe@example.com",
  "password": "SecurePass123!",
  "university": "central-university"
}
```

**Response (200 OK):**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "uuid",
      "email": "john.doe@example.com",
      "full_name": "John Doe",
      "role": "student",
      "university": "central-university"
    },
    "session": {
      "access_token": "jwt-token",
      "expires_at": 1672531200
    }
  }
}
```

**Error Responses:**

- 401: Invalid credentials
- 403: Account inactive or not verified
- 500: Server error

---

### 10.2 Topic Management Endpoints

#### POST /api/topics

**Description:** Submit a new dissertation topic (Student only)

**Authentication:** Required (JWT)

**Request Body:**

```json
{
  "title": "Machine Learning Applications in Agricultural Yield Prediction",
  "description": "This research explores the use of supervised learning algorithms to predict crop yields in Sierra Leone...",
  "methodology": "Quantitative research using regression analysis...",
  "preferred_supervisor_id": "uuid" // Optional
}
```

**Response (201 Created):**

```json
{
  "success": true,
  "message": "Topic submitted successfully",
  "data": {
    "topic": {
      "id": "uuid",
      "title": "Machine Learning Applications in Agricultural Yield Prediction",
      "status": "pending",
      "submitted_at": "2025-12-10T10:30:00Z"
    }
  }
}
```

**Error Responses:**

- 400: Invalid input / Topic already submitted for this academic year
- 401: Unauthorized
- 403: No active academic year
- 500: Server error

---

#### GET /api/topics

**Description:** Get topics (filtered by role)

**Authentication:** Required (JWT)

**Query Parameters:**

- `status` (optional): Filter by status (pending, approved, rejected)
- `academic_year_id` (optional): Filter by academic year
- `page` (optional): Page number (default: 1)
- `limit` (optional): Results per page (default: 20)

**Response (200 OK) - Department Head:**

```json
{
  "success": true,
  "data": {
    "topics": [
      {
        "id": "uuid",
        "student": {
          "id": "uuid",
          "full_name": "John Doe",
          "student_id": "CS2024001",
          "email": "john.doe@example.com"
        },
        "title": "ML in Agriculture",
        "description": "...",
        "status": "pending",
        "submitted_at": "2025-12-10T10:30:00Z",
        "preferred_supervisor": {
          "id": "uuid",
          "full_name": "Dr. Smith"
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 45,
      "total_pages": 3
    }
  }
}
```

---

#### PUT /api/topics/:id/approve

**Description:** Approve a dissertation topic (Department Head only)

**Authentication:** Required (JWT, role: department_head)

**Request Body:**

```json
{
  "approved": true,
  "rejection_reason": null // Required if approved = false
}
```

**Response (200 OK):**

```json
{
  "success": true,
  "message": "Topic approved successfully",
  "data": {
    "topic": {
      "id": "uuid",
      "status": "approved",
      "approved_at": "2025-12-10T11:00:00Z",
      "approved_by": "uuid"
    }
  }
}
```

---

### 10.3 Document Management Endpoints

#### POST /api/documents/upload

**Description:** Upload a dissertation document (Student only)

**Authentication:** Required (JWT, role: student)

**Request:** Multipart form data

- `file`: File upload (PDF/DOCX, max 10MB)
- `document_type`: enum (proposal, chapter_1, chapter_2, etc.)
- `topic_id`: UUID

**Response (201 Created):**

```json
{
  "success": true,
  "message": "Document uploaded successfully",
  "data": {
    "document": {
      "id": "uuid",
      "file_name": "proposal_v1.pdf",
      "document_type": "proposal",
      "version_number": 1,
      "file_size": 2048576,
      "status": "submitted",
      "uploaded_at": "2025-12-10T12:00:00Z"
    }
  }
}
```

**Error Responses:**

- 400: Invalid file type or size
- 401: Unauthorized
- 403: Topic not approved or no assigned supervisor
- 500: Server error

---

#### GET /api/documents/:id/download

**Description:** Download a document (Authorized users only)

**Authentication:** Required (JWT)

**Response:** Signed URL redirect (302) or direct file stream

---

### 10.4 Feedback Endpoints

#### POST /api/feedback

**Description:** Submit feedback on a document (Supervisor/Dept Head only)

**Authentication:** Required (JWT, role: supervisor or department_head)

**Request Body:**

```json
{
  "document_id": "uuid",
  "comments": "Overall, the proposal is well-structured. However, the methodology section needs more detail...",
  "rating": "needs_revision",
  "specific_feedback": {
    "methodology": "Please elaborate on your sampling strategy",
    "literature_review": "Expand on recent studies (2020-2024)"
  }
}
```

**Response (201 Created):**

```json
{
  "success": true,
  "message": "Feedback submitted successfully",
  "data": {
    "feedback": {
      "id": "uuid",
      "document_id": "uuid",
      "rating": "needs_revision",
      "submitted_at": "2025-12-10T14:00:00Z"
    }
  }
}
```

---

### 10.5 User Management Endpoints

#### GET /api/users

**Description:** Get all users (Admin only) or filtered users (Dept Head)

**Authentication:** Required (JWT, role: admin or department_head)

**Query Parameters:**

- `role` (optional): Filter by role
- `university` (optional): Filter by university
- `search` (optional): Search by name or email

**Response (200 OK):**

```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": "uuid",
        "full_name": "John Doe",
        "email": "john.doe@example.com",
        "role": "student",
        "university": "Central University",
        "is_active": true,
        "created_at": "2025-01-15T10:00:00Z"
      }
    ],
    "pagination": {...}
  }
}
```

---

#### POST /api/users

**Description:** Create a new user (Admin only)

**Authentication:** Required (JWT, role: admin)

**Request Body:**

```json
{
  "email": "newuser@example.com",
  "full_name": "Jane Smith",
  "role": "supervisor",
  "university_id": "uuid",
  "department_id": "uuid"
}
```

**Response (201 Created):**

```json
{
  "success": true,
  "message": "User created successfully. Invitation email sent.",
  "data": {
    "user": {
      "id": "uuid",
      "email": "newuser@example.com",
      "full_name": "Jane Smith",
      "role": "supervisor"
    }
  }
}
```

---

### 10.6 Notification Endpoints

#### GET /api/notifications

**Description:** Get user notifications

**Authentication:** Required (JWT)

**Query Parameters:**

- `is_read` (optional): Filter by read status (true/false)
- `limit` (optional): Number of notifications (default: 20)

**Response (200 OK):**

```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": "uuid",
        "type": "topic_approved",
        "title": "Topic Approved",
        "message": "Your dissertation topic has been approved by Dr. Johnson",
        "is_read": false,
        "created_at": "2025-12-10T09:00:00Z",
        "related_entity_type": "topic",
        "related_entity_id": "uuid"
      }
    ],
    "unread_count": 5
  }
}
```

---

#### PUT /api/notifications/:id/read

**Description:** Mark notification as read

**Authentication:** Required (JWT)

**Response (200 OK):**

```json
{
  "success": true,
  "message": "Notification marked as read"
}
```

---

## 11. UI/UX Guidelines

### 11.1 Design Principles

1. **Clarity & Simplicity**

   - Clean, uncluttered interfaces
   - Clear visual hierarchy
   - Minimal cognitive load

2. **Consistency**

   - Uniform component styling across all pages
   - Consistent terminology and labeling
   - Predictable interactions

3. **Accessibility**

   - WCAG 2.1 AA compliance
   - Keyboard navigation support
   - Screen reader compatibility
   - Sufficient color contrast (minimum 4.5:1)

4. **Responsiveness**

   - Mobile-first design approach
   - Adaptive layouts for tablet and desktop
   - Touch-friendly targets (minimum 44x44px)

5. **Performance**
   - Fast page load times (< 2 seconds)
   - Optimistic UI updates
   - Loading states for all async operations
   - Skeleton screens for better perceived performance

### 11.2 Color Palette

#### Primary Colors

- **Primary Blue:** #3B82F6 (Buttons, links, active states)
- **Primary Dark:** #1E40AF (Hover states, headings)
- **Primary Light:** #DBEAFE (Backgrounds, highlights)

#### Semantic Colors

- **Success Green:** #10B981 (Approvals, completed states)
- **Warning Yellow:** #F59E0B (Pending actions, alerts)
- **Error Red:** #EF4444 (Rejections, errors)
- **Info Blue:** #3B82F6 (Informational messages)

#### Neutral Colors

- **Text Primary:** #111827 (Gray-900) - Main headings
- **Text Secondary:** #4B5563 (Gray-700) - Body text
- **Text Tertiary:** #6B7280 (Gray-600) - Captions
- **Border:** #E5E7EB (Gray-200)
- **Background:** #FFFFFF (White)
- **Background Secondary:** #F9FAFB (Gray-50)

### 11.3 Typography

#### Font Family

- **Primary:** Inter (sans-serif)
- **Monospace:** JetBrains Mono (code)

#### Font Sizes

```css
h1: 2.25rem (36px) - font-bold
h2: 1.875rem (30px) - font-bold
h3: 1.5rem (24px) - font-semibold
h4: 1.25rem (20px) - font-semibold
body: 1rem (16px) - font-normal
small: 0.875rem (14px) - font-normal
caption: 0.75rem (12px) - font-normal
```

### 11.4 Component Library (shadcn/ui)

#### Core Components

- **Button:** Primary, Secondary, Outline, Destructive variants
- **Input:** Text, Email, Password with validation states
- **Select:** Dropdown with search capability
- **Card:** Container for grouped content
- **Badge:** Status indicators (success, warning, error, info)
- **Dialog/Modal:** For confirmations and forms
- **Toast:** For notifications and feedback messages
- **Table:** For data display with sorting/filtering
- **Progress Bar:** For milestone tracking
- **Tabs:** For organizing related content

#### Custom Components

- **StatCard:** Dashboard metrics display
- **EmptyState:** No data placeholder
- **DashboardHeader:** Page header with breadcrumbs
- **NotificationBadge:** Unread count indicator
- **DocumentCard:** Document preview with actions
- **StudentCard:** Student info with progress indicator

### 11.5 Layout Guidelines

#### Dashboard Layout

```
┌─────────────────────────────────────────────────────────────┐
│  Header: Logo | University | Notifications | User Menu      │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  Page Title                            [Action Buttons]      │
│  Breadcrumb > Navigation > Trail                             │
│  ─────────────────────────────────────────────────────────   │
│                                                               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │  Stat Card  │  │  Stat Card  │  │  Stat Card  │         │
│  └─────────────┘  └─────────────┘  └─────────────┘         │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  Main Content Area (Cards, Tables, Forms)           │    │
│  │                                                       │    │
│  └───────────────────────────────────────────────────────┘  │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

#### Form Layout

- Left-aligned labels above inputs
- Grouped related fields
- Clear error messages below inputs
- Primary action button (right), Secondary/Cancel (left)

#### Mobile Considerations

- Hamburger menu for navigation
- Stacked stat cards
- Full-width forms
- Bottom navigation for primary actions

### 11.6 Interaction Patterns

#### Loading States

- Spinner for short operations (< 2 seconds)
- Skeleton screens for data fetching
- Progress bar for file uploads
- Optimistic UI updates where possible

#### Empty States

- Descriptive illustration or icon
- Clear message explaining why it's empty
- Call-to-action button (if applicable)

#### Error Handling

- Toast notifications for transient errors
- Inline validation for forms
- Error summary at top of forms (multi-field errors)
- Retry mechanism for failed operations

#### Success Feedback

- Toast notification for successful actions
- Checkmark animation for confirmations
- Auto-dismiss after 5 seconds (configurable)

### 11.7 Accessibility Requirements

#### Keyboard Navigation

- All interactive elements focusable
- Logical tab order
- Skip navigation link
- Keyboard shortcuts for common actions

#### Screen Reader Support

- Semantic HTML (`<header>`, `<nav>`, `<main>`, `<article>`)
- ARIA labels for icon buttons
- ARIA live regions for dynamic content
- Alt text for all images

#### Color Contrast

- Text: Minimum 4.5:1 ratio
- Large text: Minimum 3:1 ratio
- Interactive elements: 3:1 ratio against background

### 11.8 Responsive Breakpoints

```css
mobile: 0px - 640px
tablet: 641px - 1024px
desktop: 1025px - 1280px
wide: 1281px+
```

---

## 12. Success Metrics & KPIs

### 12.1 User Adoption Metrics

| Metric                    | Target            | Measurement Method |
| ------------------------- | ----------------- | ------------------ |
| Total Registered Users    | 1000+ in 6 months | Database count     |
| Active Users (Monthly)    | 80% of registered | Login activity     |
| User Retention (3 months) | 75%               | Cohort analysis    |
| Average Session Duration  | 8+ minutes        | Analytics          |

### 12.2 Operational Efficiency Metrics

| Metric                    | Baseline (Manual) | Target (Digital) | % Improvement |
| ------------------------- | ----------------- | ---------------- | ------------- |
| Topic Approval Time       | 4-6 weeks         | 1-2 weeks        | 66%           |
| Document Turnaround       | 2-3 weeks         | 3-5 days         | 80%           |
| Administrative Hours/Week | 20 hours          | 8 hours          | 60%           |
| On-time Completion Rate   | 65%               | 85%              | 31%           |

### 12.3 User Satisfaction Metrics

| Metric                       | Target   | Measurement Method     |
| ---------------------------- | -------- | ---------------------- |
| Overall Satisfaction (NPS)   | 70+      | Quarterly survey       |
| System Usability Scale (SUS) | 80+      | Post-onboarding survey |
| Feature Adoption Rate        | 75%+     | Usage analytics        |
| Support Ticket Volume        | < 5/week | Support system         |

### 12.4 Technical Performance Metrics

| Metric                  | Target      | Monitoring Tool    |
| ----------------------- | ----------- | ------------------ |
| Page Load Time (p95)    | < 2 seconds | Vercel Analytics   |
| API Response Time (p95) | < 500ms     | Sentry Performance |
| Uptime                  | 99.5%       | Uptime monitoring  |
| Error Rate              | < 0.1%      | Sentry             |
| Lighthouse Score        | 90+         | Automated audits   |

### 12.5 Business Impact Metrics

| Metric                        | Target         | Measurement Period |
| ----------------------------- | -------------- | ------------------ |
| Cost Reduction                | 40% vs. manual | Annual             |
| Student Satisfaction          | 90%            | Per semester       |
| Supervisor Workload Reduction | 30%            | Per semester       |
| Report Generation Time        | 90% faster     | Quarterly          |

---

## 13. Timeline & Milestones

### Phase 1: MVP Launch (Completed)

**Duration:** 3 months  
**Status:** ✅ Completed

- ✅ Core authentication system
- ✅ User management (all roles)
- ✅ Topic submission and approval workflow
- ✅ Supervisor assignment
- ✅ Document upload and versioning
- ✅ Basic dashboard for all roles
- ✅ Notification system
- ✅ Deployment to production (Vercel)

### Phase 2: Enhancements (In Progress)

**Duration:** 2 months  
**Status:** 🚧 70% Complete

- ✅ Advanced analytics dashboard (Dept Head)
- 🚧 Meeting scheduler (80% complete)
- 🔜 Chapter review workflow (Dept Head approval)
- 🔜 Bulk operations (topic approval, user import)
- 🔜 Export/reporting features
- 🔜 Email notification preferences
- 🔜 Mobile app (PWA optimization)

**Deliverables:**

- Meeting scheduler fully functional
- Chapter approval workflow implemented
- CSV import/export for users
- Customizable notification settings

### Phase 3: Advanced Features (Planned)

**Duration:** 3 months  
**Status:** 🔜 Planned (Q1 2026)

- 🔜 Multi-factor authentication (MFA)
- 🔜 Advanced search and filtering
- 🔜 Calendar integration (Google Calendar, Outlook)
- 🔜 Document commenting (inline annotations)
- 🔜 Progress reports and certificates
- 🔜 Plagiarism detection integration
- 🔜 Mobile native apps (iOS, Android)

**Deliverables:**

- MFA enabled for all users
- Integrated calendar system
- Plagiarism detection (Turnitin API)
- Native mobile apps submitted to app stores

### Phase 4: Premium Features (Future)

**Duration:** 4 months  
**Status:** 🔮 Planned (Q2-Q3 2026)

- 🔮 AI-powered feedback assistant
- 🔮 Automated plagiarism detection
- 🔮 Smart deadline reminders
- 🔮 Writing analytics (readability, complexity)
- 🔮 Reference management integration (Zotero, Mendeley)
- 🔮 Video conferencing integration
- 🔮 Advanced analytics and predictive insights

**Deliverables:**

- AI feedback suggestions powered by LLM
- Integrated plagiarism checker
- Video call within platform
- Predictive analytics for at-risk students

### Continuous Improvements (Ongoing)

- Performance optimizations
- Security audits and patches
- User feedback incorporation
- Bug fixes and maintenance
- Documentation updates

---

## 14. Future Enhancements

### 14.1 AI-Powered Features

#### 14.1.1 AI Feedback Assistant

**Description:** LLM-powered assistant that provides preliminary feedback on student submissions

**Features:**

- Grammar and style checking
- Structure analysis (introduction, methodology, conclusion)
- Clarity and coherence scoring
- Automated suggestions for improvement
- Citation format checking

**Technology:** OpenAI GPT-4 API or similar

**Benefits:**

- Faster initial feedback for students
- Reduces supervisor workload
- Helps students improve before formal submission

---

#### 14.1.2 Smart Deadline Management

**Description:** Intelligent deadline reminders based on student progress

**Features:**

- Predictive analysis of completion likelihood
- Personalized reminder schedules
- At-risk student identification
- Suggested intervention actions for supervisors

**Benefits:**

- Reduces late submissions
- Proactive student support
- Better time management for students

---

### 14.2 Advanced Collaboration Features

#### 14.2.1 Real-time Document Collaboration

**Description:** Google Docs-style collaborative editing

**Features:**

- Multiple users can view/comment simultaneously
- Live cursor tracking
- Comment threads
- Resolved/unresolved feedback tracking
- Version comparison side-by-side

**Technology:** CRDT (Conflict-free Replicated Data Types) or Yjs

---

#### 14.2.2 Video Conferencing Integration

**Description:** Built-in video meetings for supervisor-student interactions

**Features:**

- One-click meeting launch from dashboard
- Screen sharing for document review
- Meeting recording (with consent)
- Automated meeting notes transcription
- Calendar integration

**Technology:** Agora, Daily.co, or Whereby API

---

### 14.3 Analytics & Insights

#### 14.3.1 Predictive Analytics Dashboard

**Description:** Machine learning models to predict student outcomes

**Features:**

- Completion probability scoring
- Time-to-completion estimates
- Risk factors identification
- Intervention recommendations
- Department-wide trend analysis

**Benefits:**

- Early identification of struggling students
- Data-driven decision-making
- Resource allocation optimization

---

#### 14.3.2 Writing Analytics

**Description:** Detailed analysis of student writing quality over time

**Features:**

- Readability scores (Flesch-Kincaid)
- Vocabulary complexity tracking
- Sentence structure analysis
- Improvement trend visualization
- Benchmarking against peers (anonymized)

---

### 14.4 Integration Ecosystem

#### 14.4.1 Reference Management Integration

**Description:** Connect with Zotero, Mendeley, EndNote

**Features:**

- Import references from external tools
- Automatic citation formatting
- Bibliography generation
- Citation style switching (APA, MLA, Chicago)

---

#### 14.4.2 Plagiarism Detection

**Description:** Integrated plagiarism checking (Turnitin, Copyscape)

**Features:**

- Automatic plagiarism scan on submission
- Similarity percentage reporting
- Source identification
- Report generation for supervisors

---

#### 14.4.3 Learning Management System (LMS) Integration

**Description:** Connect with Moodle, Canvas, Blackboard

**Features:**

- Single sign-on (SSO)
- Grade synchronization
- Assignment linking
- Unified student profiles

---

### 14.5 Mobile Native Apps

#### 14.5.1 iOS and Android Apps

**Description:** Native mobile applications for better mobile experience

**Features:**

- Push notifications
- Offline document viewing
- Mobile-optimized document upload
- Biometric authentication
- Camera document scanning

**Technology:** React Native or Flutter

---

### 14.6 Multi-language Support

**Languages (Priority Order):**

1. English (default)
2. French (for West African universities)
3. Krio (Sierra Leone local language)
4. Portuguese (for potential expansion)

**Implementation:**

- i18n library (next-i18next)
- Language switcher in user profile
- Localized notifications and emails
- RTL support for future Arabic expansion

---

## 15. Appendices

### 15.1 Glossary

| Term                   | Definition                                                                                                     |
| ---------------------- | -------------------------------------------------------------------------------------------------------------- |
| **Academic Year**      | A defined period (typically 12 months) during which academic activities occur. Controlled by Department Heads. |
| **RBAC**               | Role-Based Access Control - Security model where permissions are assigned based on user roles.                 |
| **RLS**                | Row-Level Security - Database-level access control that restricts data access based on user context.           |
| **JWT**                | JSON Web Token - Compact token format for secure information transmission.                                     |
| **Milestone**          | A significant stage in the dissertation process (e.g., topic approval, chapter completion).                    |
| **Soft Delete**        | Marking records as deleted without physically removing them from the database.                                 |
| **Dissertation Topic** | The proposed research subject submitted by a student for approval.                                             |
| **Supervisor**         | Faculty member assigned to guide and review a student's dissertation work.                                     |
| **Department Head**    | Faculty member responsible for overseeing dissertation processes in their department.                          |
| **Topic Approval**     | The process by which Department Heads review and approve/reject student topics.                                |
| **Document Version**   | A specific iteration of an uploaded dissertation document.                                                     |

### 15.2 Acronyms

| Acronym  | Full Form                                         |
| -------- | ------------------------------------------------- |
| **API**  | Application Programming Interface                 |
| **CRUD** | Create, Read, Update, Delete                      |
| **CSRF** | Cross-Site Request Forgery                        |
| **ERD**  | Entity Relationship Diagram                       |
| **GDPR** | General Data Protection Regulation                |
| **IPAM** | Institute of Public Administration and Management |
| **JWT**  | JSON Web Token                                    |
| **KPI**  | Key Performance Indicator                         |
| **LMS**  | Learning Management System                        |
| **MFA**  | Multi-Factor Authentication                       |
| **MVP**  | Minimum Viable Product                            |
| **NPS**  | Net Promoter Score                                |
| **PDF**  | Portable Document Format                          |
| **PRD**  | Product Requirements Document                     |
| **PWA**  | Progressive Web App                               |
| **RBAC** | Role-Based Access Control                         |
| **REST** | Representational State Transfer                   |
| **RLS**  | Row-Level Security                                |
| **SQL**  | Structured Query Language                         |
| **SSO**  | Single Sign-On                                    |
| **SUS**  | System Usability Scale                            |
| **TLS**  | Transport Layer Security                          |
| **UI**   | User Interface                                    |
| **UX**   | User Experience                                   |
| **UUID** | Universally Unique Identifier                     |
| **WCAG** | Web Content Accessibility Guidelines              |
| **XSS**  | Cross-Site Scripting                              |

### 15.3 Reference Documents

1. **README.md** - Project overview and setup instructions
2. **README_UNDERGRAD_FLOW.md** - Undergraduate dissertation workflow documentation
3. **FEATURE_BREAKDOWN.md** - Detailed feature specifications by role
4. **IMPLEMENTATION_SUMMARY.md** - Development progress tracking
5. **API Documentation** (Swagger/OpenAPI) - Available at `/api/docs` (planned)
6. **Database Migration Scripts** - Located in `/supabase/migrations/`

### 15.4 Support & Contact

**Technical Support:**

- Email: support@apluscreation.com
- In-app Support Ticket System
- Response Time: 24-48 hours

**Development Team:**

- Product Owner: [Name]
- Lead Developer: [Name]
- Frontend Developer: [Name]
- Backend Developer: [Name]
- QA Engineer: [Name]

**Project Repository:**

- GitHub: [Repository URL]
- Documentation: [Wiki URL]
- Issue Tracker: [Issues URL]

---

## Document Change Log

| Version | Date       | Author       | Changes              |
| ------- | ---------- | ------------ | -------------------- |
| 1.0     | 2025-12-10 | Product Team | Initial PRD creation |

---

**End of Product Requirements Document**

---

## Next Steps for Team Collaboration

1. **Review Meeting:** Schedule a team review session to discuss this PRD
2. **Assign Ownership:** Assign feature owners for Phase 2-4 items
3. **Sprint Planning:** Break down Phase 2 features into development sprints
4. **Technical Design:** Create detailed technical design documents for complex features
5. **User Testing:** Conduct usability testing with representative users
6. **Feedback Loop:** Establish regular feedback collection mechanism

---

_This PRD is a living document and should be updated as the product evolves._
