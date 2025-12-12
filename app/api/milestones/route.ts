import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"
import { db } from "@/lib/database-service"
import { handleApiError, createValidationError } from "@/lib/api-errors"
import { z } from "zod"

const createMilestoneSchema = z.object({
  project_id: z.string().uuid("Invalid project ID"),
  name: z.string().min(1, "Milestone name is required"),
  description: z.string().optional(),
  due_date: z.string().optional(),
  completed: z.boolean().default(false),
})

const updateMilestoneSchema = z.object({
  name: z.string().min(1, "Milestone name is required").optional(),
  description: z.string().optional(),
  due_date: z.string().optional(),
  completed: z.boolean().optional(),
})

// GET - Fetch milestones for a project
export async function GET(request: NextRequest) {
  try {
    const { user } = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get("projectId")

    if (!projectId) {
      return createValidationError("projectId", "Project ID is required")
    }

    // Verify user has access to this project
    const supabase = await db.getClient()
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("student_id, supervisor_id")
      .eq("id", projectId)
      .maybeSingle()

    if (projectError) {
      serverLogger.error("Error checking project access", projectError, { projectId, userId: user.id })
      return NextResponse.json({ error: "Failed to verify project access" }, { status: 500 })
    }

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }

    const userRole = user.user_metadata?.role || "student"
    const hasAccess =
      project.student_id === user.id ||
      project.supervisor_id === user.id ||
      userRole === "admin"

    if (!hasAccess) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Fetch milestones
    const { data: milestones, error: milestonesError } = await supabase
      .from("milestones")
      .select("*")
      .eq("project_id", projectId)
      .order("due_date", { ascending: true, nullsFirst: false })

    if (milestonesError) {
      serverLogger.error("Failed to fetch milestones", milestonesError, { projectId, userId: user.id })
      return NextResponse.json({ error: "Failed to fetch milestones" }, { status: 500 })
    }

    return NextResponse.json(milestones || [])
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/milestones", operation: "GET" })
  }
}

// POST - Create new milestone
export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAuth(request)
    const body = await request.json()
    const validatedData = createMilestoneSchema.parse(body)

    // Verify user has access to this project
    const supabase = await db.getClient()
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("student_id, supervisor_id")
      .eq("id", validatedData.project_id)
      .maybeSingle()

    if (projectError) {
      serverLogger.error("Error checking project access", projectError, { projectId: validatedData.project_id, userId: user.id })
      return NextResponse.json({ error: "Failed to verify project access" }, { status: 500 })
    }

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }

    const userRole = user.user_metadata?.role || "student"
    const hasAccess =
      project.student_id === user.id ||
      project.supervisor_id === user.id ||
      userRole === "admin"

    if (!hasAccess) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Create milestone
    const { data: milestone, error: milestoneError } = await supabase
      .from("milestones")
      .insert({
        project_id: validatedData.project_id,
        name: validatedData.name,
        description: validatedData.description,
        due_date: validatedData.due_date,
        completed: validatedData.completed || false,
      })
      .select()
      .single()

    if (milestoneError) {
      serverLogger.error("Failed to create milestone", milestoneError, {
        projectId: validatedData.project_id,
        userId: user.id,
      })
      return NextResponse.json({ error: "Failed to create milestone" }, { status: 500 })
    }

    serverLogger.debug("Milestone created", { milestoneId: milestone.id, projectId: validatedData.project_id })

    return NextResponse.json(milestone, { status: 201 })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Validation error", details: error.errors }, { status: 400 })
    }
    return handleApiError(error, { path: "/api/milestones", operation: "POST" })
  }
}

// PUT - Update milestone
export async function PUT(request: NextRequest) {
  try {
    const { user } = await requireAuth(request)
    const body = await request.json()
    const { milestoneId, ...updates } = body

    if (!milestoneId) {
      return createValidationError("milestoneId", "Milestone ID is required")
    }

    const validatedUpdates = updateMilestoneSchema.parse(updates)

    const supabase = await db.getClient()

    // Get milestone and verify access
    const { data: milestone, error: milestoneError } = await supabase
      .from("milestones")
      .select("project_id, projects!inner(student_id, supervisor_id)")
      .eq("id", milestoneId)
      .single()

    if (milestoneError || !milestone) {
      return NextResponse.json({ error: "Milestone not found" }, { status: 404 })
    }

    const project = milestone.projects as any
    const userRole = user.user_metadata?.role || "student"
    const hasAccess =
      project.student_id === user.id ||
      project.supervisor_id === user.id ||
      userRole === "admin"

    if (!hasAccess) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Update milestone
    const { data: updatedMilestone, error: updateError } = await supabase
      .from("milestones")
      .update({
        ...validatedUpdates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", milestoneId)
      .select()
      .single()

    if (updateError) {
      serverLogger.error("Failed to update milestone", updateError, { milestoneId, userId: user.id })
      return NextResponse.json({ error: "Failed to update milestone" }, { status: 500 })
    }

    return NextResponse.json(updatedMilestone)
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Validation error", details: error.errors }, { status: 400 })
    }
    return handleApiError(error, { path: "/api/milestones", operation: "PUT" })
  }
}

// DELETE - Delete milestone
export async function DELETE(request: NextRequest) {
  try {
    const { user } = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const milestoneId = searchParams.get("milestoneId")

    if (!milestoneId) {
      return createValidationError("milestoneId", "Milestone ID is required")
    }

    const supabase = await db.getClient()

    // Get milestone and verify access
    const { data: milestone, error: milestoneError } = await supabase
      .from("milestones")
      .select("project_id, projects!inner(student_id, supervisor_id)")
      .eq("id", milestoneId)
      .single()

    if (milestoneError || !milestone) {
      return NextResponse.json({ error: "Milestone not found" }, { status: 404 })
    }

    const project = milestone.projects as any
    const userRole = user.user_metadata?.role || "student"
    const hasAccess =
      project.student_id === user.id ||
      project.supervisor_id === user.id ||
      userRole === "admin"

    if (!hasAccess) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Delete milestone
    const { error: deleteError } = await supabase.from("milestones").delete().eq("id", milestoneId)

    if (deleteError) {
      serverLogger.error("Failed to delete milestone", deleteError, { milestoneId, userId: user.id })
      return NextResponse.json({ error: "Failed to delete milestone" }, { status: 500 })
    }

    return NextResponse.json({ message: "Milestone deleted successfully" })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/milestones", operation: "DELETE" })
  }
}

