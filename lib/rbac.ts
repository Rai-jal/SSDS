/**
 * Role-Based Access Control (RBAC) utilities
 * Centralized role checking and permission management
 */

import { NextRequest } from "next/server";
import { requireAuth } from "./api-auth";
import { createForbiddenError } from "./api-errors";

export type UserRole = "admin" | "supervisor" | "student" | "department_head";

export type AccessScope = "own" | "assigned" | "department" | "all";

export interface Permission {
  resource: string;
  action: string;
  roles: UserRole[];
  scope?: AccessScope;
  description?: string;
}

/**
 * Permission definitions
 * Define what each role can do
 */
export const permissions: Permission[] = [
  // User & identity
  { resource: "users", action: "create", roles: ["admin", "department_head"], scope: "department" },
  { resource: "users", action: "read", roles: ["admin", "department_head", "supervisor"], scope: "department" },
  { resource: "users", action: "update", roles: ["admin", "department_head"], scope: "department" },
  { resource: "users", action: "delete", roles: ["admin"], scope: "all" },
  { resource: "users", action: "activate", roles: ["admin", "department_head"], scope: "department" },

  // Academic years
  { resource: "academic_years", action: "read", roles: ["admin", "department_head", "supervisor", "student"], scope: "all" },
  { resource: "academic_years", action: "activate", roles: ["admin"], scope: "all" },

  // Projects
  { resource: "projects", action: "read", roles: ["admin", "supervisor", "student", "department_head"], scope: "assigned" },
  { resource: "projects", action: "create", roles: ["admin", "student"], scope: "own" },
  { resource: "projects", action: "update", roles: ["admin", "supervisor", "department_head"], scope: "assigned" },
  { resource: "projects", action: "archive", roles: ["admin", "department_head"], scope: "department" },

  // Documents & versions
  { resource: "documents", action: "read", roles: ["admin", "supervisor", "student", "department_head"], scope: "assigned" },
  { resource: "documents", action: "create", roles: ["admin", "supervisor", "student"], scope: "assigned" },
  { resource: "documents", action: "update", roles: ["admin", "supervisor"], scope: "assigned" },
  { resource: "documents", action: "delete", roles: ["admin"], scope: "all" },
  { resource: "document_versions", action: "read", roles: ["admin", "supervisor", "student"], scope: "assigned" },

  // Milestones/progress
  { resource: "progress", action: "read", roles: ["admin", "supervisor", "department_head", "student"], scope: "assigned" },
  { resource: "milestones", action: "create", roles: ["admin", "supervisor"], scope: "assigned" },
  { resource: "milestones", action: "update", roles: ["admin", "supervisor"], scope: "assigned" },
  { resource: "milestones", action: "delete", roles: ["admin"], scope: "all" },

  // Messaging & notifications
  { resource: "messages", action: "read", roles: ["admin", "supervisor", "student"], scope: "assigned" },
  { resource: "messages", action: "create", roles: ["admin", "supervisor", "student"], scope: "assigned" },
  { resource: "notifications", action: "read", roles: ["admin", "department_head", "supervisor", "student"], scope: "own" },
  { resource: "notifications", action: "create", roles: ["admin", "department_head"], scope: "department" },
  { resource: "notifications", action: "send_email", roles: ["admin"], scope: "all" },

  // Calendar / meetings
  { resource: "calendar", action: "read", roles: ["admin", "supervisor", "student", "department_head"], scope: "assigned" },
  { resource: "calendar", action: "create", roles: ["admin", "supervisor", "department_head"], scope: "department" },

  // Supervisor assignments
  { resource: "assignments", action: "read", roles: ["admin", "department_head", "supervisor"], scope: "department" },
  { resource: "assignments", action: "create", roles: ["admin", "department_head"], scope: "department" },
  { resource: "assignments", action: "update", roles: ["admin", "department_head"], scope: "department" },
  { resource: "assignments", action: "respond", roles: ["supervisor"], scope: "assigned" },
  { resource: "assignments", action: "escalate", roles: ["admin", "department_head"], scope: "department" },

  // Departments / students / supervisors
  { resource: "departments", action: "read", roles: ["admin", "department_head", "supervisor", "student"], scope: "department" },
  { resource: "departments", action: "create", roles: ["admin"], scope: "all" },
  { resource: "departments", action: "update", roles: ["admin"], scope: "all" },
  { resource: "students", action: "read", roles: ["admin", "department_head", "supervisor"], scope: "department" },
  { resource: "supervisors", action: "read", roles: ["admin", "department_head"], scope: "department" },
  { resource: "supervisors", action: "create", roles: ["admin", "department_head"], scope: "department" },

  // Topic workflow
  { resource: "topics", action: "submit", roles: ["student"], scope: "own" },
  { resource: "topics", action: "read", roles: ["admin", "department_head", "supervisor", "student"], scope: "assigned" },
  { resource: "topics", action: "decision", roles: ["admin", "department_head"], scope: "department" },

  // Proposal approvals
  { resource: "proposals", action: "submit", roles: ["student"], scope: "own" },
  { resource: "proposals", action: "review", roles: ["supervisor", "department_head", "admin"], scope: "assigned" },
  { resource: "proposals", action: "approve", roles: ["supervisor", "department_head", "admin"], scope: "assigned" },
  { resource: "proposals", action: "reject", roles: ["supervisor", "department_head", "admin"], scope: "assigned" },

  // Chapter lifecycle
  { resource: "chapters", action: "submit", roles: ["student"], scope: "own" },
  { resource: "chapters", action: "review", roles: ["supervisor", "department_head"], scope: "assigned" },
  { resource: "chapters", action: "approve", roles: ["supervisor", "department_head", "admin"], scope: "assigned" },
  { resource: "chapters", action: "request_revision", roles: ["supervisor", "department_head"], scope: "assigned" },

  // Final submission
  { resource: "final_submissions", action: "submit", roles: ["student"], scope: "own" },
  { resource: "final_submissions", action: "review", roles: ["supervisor", "department_head"], scope: "assigned" },
  { resource: "final_submissions", action: "approve", roles: ["department_head", "admin"], scope: "department" },
  { resource: "final_submissions", action: "reject", roles: ["department_head", "admin"], scope: "department" },

  // Viva / defence
  { resource: "viva", action: "schedule", roles: ["department_head", "admin"], scope: "department" },
  { resource: "viva", action: "read", roles: ["admin", "department_head", "supervisor", "student"], scope: "assigned" },
  { resource: "viva", action: "record_result", roles: ["department_head", "admin"], scope: "department" },

  // Notifications & audit trail
  { resource: "audit_logs", action: "read", roles: ["admin"], scope: "all" },
];

/**
 * Check if a role has permission for a resource and action
 */
export function hasPermission(
  role: UserRole,
  resource: string,
  action: string
): boolean {
  const permission = permissions.find(
    (p) => p.resource === resource && p.action === action
  );

  if (!permission) {
    // Default deny if permission not defined
    return false;
  }

  return permission.roles.includes(role);
}

/**
 * Require permission for an API route
 * Throws 403 if user doesn't have permission
 */
export async function requirePermission(
  request: NextRequest,
  resource: string,
  action: string
): Promise<{ user: any; role: UserRole; scope?: AccessScope }> {
  const { user } = await requireAuth(request);

  // Get user role
  let userRole: UserRole = (user.user_metadata?.role as UserRole) || "student";

  // If not in metadata, check database
  if (
    !userRole ||
    !["admin", "supervisor", "student", "department_head"].includes(userRole)
  ) {
    const { supabase } = await requireAuth(request);
    const { data: userData } = await supabase
      .from("users")
      .select("role")
      .eq("id", user.id)
      .single();

    if (userData) {
      userRole = userData.role as UserRole;
    }
  }

  const permission = permissions.find(
    (p) => p.resource === resource && p.action === action
  );

  if (!permission || !permission.roles.includes(userRole)) {
    throw createForbiddenError(
      `You don't have permission to ${action} ${resource}`
    );
  }

  return { user, role: userRole, scope: permission.scope };
}

/**
 * Check if user can access a specific project
 */
export function canAccessProject(
  userId: string,
  userRole: UserRole,
  project: { student_id: string; supervisor_id: string | null }
): boolean {
  // Admins can access all projects
  if (userRole === "admin") {
    return true;
  }

  // Students can access their own projects
  if (userRole === "student" && project.student_id === userId) {
    return true;
  }

  // Supervisors can access projects they supervise
  if (userRole === "supervisor" && project.supervisor_id === userId) {
    return true;
  }

  // Department heads can access projects in their department (checked at API level)
  if (userRole === "department_head") {
    return true; // Will be filtered by department at API level
  }

  return false;
}

/**
 * Check if user can access a specific document
 */
export function canAccessDocument(
  userId: string,
  userRole: UserRole,
  document: {
    project?: { student_id: string; supervisor_id: string | null };
    uploaded_by?: string;
  }
): boolean {
  // Admins can access all documents
  if (userRole === "admin") {
    return true;
  }

  // If document has project info, check project access
  if (document.project) {
    return canAccessProject(userId, userRole, document.project);
  }

  // Users can access documents they uploaded
  if (document.uploaded_by === userId) {
    return true;
  }

  return false;
}
