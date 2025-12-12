import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"
import { db } from "@/lib/database-service"
import { handleApiError, createValidationError } from "@/lib/api-errors"
import { sanitizeText } from "@/lib/sanitize"
import { z } from "zod"

export async function GET(request: NextRequest) {
  try {
    // Check if we're in preview mode (mock client)
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (!url) {
      // Return mock data for preview
      return NextResponse.json([
        {
          id: "1",
          title: "AI in Healthcare",
          student_name: "John Doe",
          supervisor_name: "Dr. Smith",
          status: "In Progress",
          created_at: new Date().toISOString(),
        },
        {
          id: "2",
          title: "Blockchain Applications",
          student_name: "Jane Smith",
          supervisor_name: "Dr. Johnson",
          status: "Under Review",
          created_at: new Date().toISOString(),
        },
      ])
    }

    // Require authentication
    const { user } = await requireAuth(request)
    
    // Get user role from metadata
    const userRole = user.user_metadata?.role || "student"
    
    // Fetch projects from database based on user role
    const projects = await db.getProjectsByUser(user.id, userRole)
    
    serverLogger.debug("Fetched projects", { userId: user.id, role: userRole, count: projects.length })
    
    return NextResponse.json(projects)
  } catch (error) {
    // If it's a NextResponse (from requireAuth), return it directly
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/projects" })
  }
}

export async function POST(request: NextRequest) {
  try {
    // Check if we're in preview mode
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (!url) {
      const projectData = await request.json()
      // Return mock success response
      return NextResponse.json(
        {
          id: Math.random().toString(36).substr(2, 9),
          ...projectData,
          created_at: new Date().toISOString(),
          status: "Draft",
        },
        { status: 201 },
      )
    }

    // Require authentication
    const { user } = await requireAuth(request)
    
    // Get user role and university from metadata
    const userRole = user.user_metadata?.role || "student"
    const universityId = user.user_metadata?.university_id || "550e8400-e29b-41d4-a716-446655440001" // Default to Central University

    const projectData = await request.json()
    
    // Validate with Zod schema
    const projectSchema = z.object({
      title: z.string().min(1, "Project title is required").max(500, "Title too long"),
      description: z.string().max(5000, "Description too long").optional().nullable(),
      student_id: z.string().uuid().optional(),
      supervisor_id: z.string().uuid().optional().nullable(),
      status: z.enum(["active", "completed", "suspended"]).optional(),
      progress_percentage: z.number().int().min(0).max(100).optional(),
      start_date: z.string().datetime().optional().nullable(),
      expected_completion_date: z.string().datetime().optional().nullable(),
    })
    
    const validationResult = projectSchema.safeParse(projectData)
    
    if (!validationResult.success) {
      const firstError = validationResult.error.errors[0]
      return createValidationError(firstError.path.join("."), firstError.message)
    }
    
    const validatedData = validationResult.data
    
    // Sanitize text inputs
    const sanitizedTitle = sanitizeText(validatedData.title)
    const sanitizedDescription = validatedData.description ? sanitizeText(validatedData.description) : null
    
    // Prepare project data for database
    const newProjectData = {
      university_id: universityId,
      student_id: userRole === "student" ? user.id : validatedData.student_id,
      supervisor_id: validatedData.supervisor_id || null,
      title: sanitizedTitle,
      description: sanitizedDescription,
      status: validatedData.status || "active",
      progress_percentage: validatedData.progress_percentage || 0,
      start_date: validatedData.start_date || null,
      expected_completion_date: validatedData.expected_completion_date || null,
    }
    
    // Create project in database
    const newProject = await db.createProject(newProjectData)
    
    serverLogger.debug("Created project", { projectId: newProject.id, userId: user.id })
    
    return NextResponse.json(newProject, { status: 201 })
  } catch (error) {
    // If it's a NextResponse (from requireAuth), return it directly
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/projects", operation: "create" })
  }
}
