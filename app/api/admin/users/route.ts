import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { handleApiError } from "@/lib/api-errors"
import { serverLogger } from "@/lib/logger"
import { createClient } from "@supabase/supabase-js"
import { z } from "zod"

// Validation schemas
const createUserSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  firstName: z.string().min(2, "First name must be at least 2 characters"),
  lastName: z.string().min(2, "Last name must be at least 2 characters"),
  role: z.enum(["admin", "supervisor", "student", "department_head"], {
    required_error: "Role is required",
  }),
  department: z.string().min(2, "Department must be at least 2 characters").optional(),
  studentId: z.string().optional(),
  universityId: z.string().uuid().optional(),
})

const updateUserSchema = z.object({
  email: z.string().email("Invalid email address").optional(),
  firstName: z.string().min(2, "First name must be at least 2 characters").optional(),
  lastName: z.string().min(2, "Last name must be at least 2 characters").optional(),
  role: z.enum(["admin", "supervisor", "student", "department_head"]).optional(),
  department: z.string().min(2, "Department must be at least 2 characters").optional(),
  studentId: z.string().optional(),
  is_active: z.boolean().optional(),
})

// GET - Fetch all users (admin only)
export async function GET(request: NextRequest) {
  try {
    // Require admin role
    const { user, supabase } = await requireAuth(request, "admin")

    // Get query parameters
    const { searchParams } = new URL(request.url)
    const role = searchParams.get("role") || undefined
    const universityId = searchParams.get("university_id") || undefined

    // Build query
    let query = supabase.from("users").select("*")

    if (role) {
      query = query.eq("role", role)
    }

    if (universityId) {
      query = query.eq("university_id", universityId)
    }

    const { data, error } = await query.order("created_at", { ascending: false })

    if (error) {
      // Log detailed error information
      serverLogger.error("Failed to fetch users from database", error, { 
        userId: user.id,
        userEmail: user.email,
        userRole: user.user_metadata?.role,
        role, 
        universityId,
        errorMessage: error.message,
        errorCode: error.code,
        errorDetails: error,
        errorHint: error.hint
      })
      
      // Provide more helpful error message
      let errorMessage = "Failed to fetch users"
      if (error.code === "42501") {
        errorMessage = "Permission denied: RLS policy blocking access. Check if you have admin role."
      } else if (error.code === "PGRST116") {
        errorMessage = "No rows returned: RLS policy may be too restrictive."
      } else if (error.message) {
        errorMessage = error.message
      }
      
      return NextResponse.json({ 
        error: errorMessage,
        details: error.message,
        code: error.code,
        hint: error.hint || "This is likely an RLS (Row Level Security) policy issue. Ensure your user has 'admin' role in the database."
      }, { status: 500 })
    }

    serverLogger.debug("Fetched users", { 
      count: data?.length || 0, 
      role, 
      userId: user.id 
    })

    serverLogger.debug("Fetched users successfully", { 
      count: data?.length || 0, 
      role, 
      userId: user.id 
    })

    return NextResponse.json(data || [])
  } catch (error) {
    // If it's a NextResponse (from requireAuth), return it directly with better error message
    if (error instanceof NextResponse) {
      // Try to extract the error message from the response
      return error
    }
    
    // Log the error for debugging
    serverLogger.error("Error in GET /api/admin/users", error, {
      path: "/api/admin/users",
      operation: "GET"
    })
    
    return handleApiError(error, { path: "/api/admin/users", operation: "GET" })
  }
}

// POST - Create new user (admin only)
export async function POST(request: NextRequest) {
  try {
    // Require admin role
    const { user: adminUser, supabase } = await requireAuth(request, "admin")

    const body = await request.json()
    const validatedData = createUserSchema.parse(body)

    // Get admin's university_id from their profile
    let adminUniversityId = validatedData.universityId
    if (!adminUniversityId) {
      const { data: adminProfile } = await supabase
        .from("users")
        .select("university_id")
        .eq("id", adminUser.id)
        .single()
      
      adminUniversityId = adminProfile?.university_id || "550e8400-e29b-41d4-a716-446655440001"
    }

    // Get service role key for admin operations
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!serviceRoleKey) {
      serverLogger.error("SUPABASE_SERVICE_ROLE_KEY not configured")
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      )
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (!supabaseUrl) {
      serverLogger.error("NEXT_PUBLIC_SUPABASE_URL not configured")
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      )
    }

    // Create Supabase admin client
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    // Check if email already exists
    const { data: existingUser } = await supabaseAdmin
      .from("users")
      .select("id, email, student_id")
      .eq("email", validatedData.email)
      .maybeSingle()

    if (existingUser) {
      return NextResponse.json(
        { 
          error: `A user with the email "${validatedData.email}" already exists. Please use a different email address.`,
          code: "EMAIL_EXISTS"
        },
        { status: 400 }
      )
    }

    // Check if student_id already exists (if provided)
    if (validatedData.studentId) {
      const { data: existingStudent } = await supabaseAdmin
        .from("users")
        .select("id, student_id")
        .eq("student_id", validatedData.studentId)
        .maybeSingle()

      if (existingStudent) {
        return NextResponse.json(
          { 
            error: `A student with ID "${validatedData.studentId}" already exists. Please use a different student ID.`,
            code: "STUDENT_ID_EXISTS"
          },
          { status: 400 }
        )
      }
    }

    // Create user in Supabase Auth
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: validatedData.email,
      password: validatedData.password,
      email_confirm: true,
      user_metadata: {
        first_name: validatedData.firstName,
        last_name: validatedData.lastName,
        role: validatedData.role,
        department: validatedData.department,
        student_id: validatedData.studentId,
      },
    })

    if (authError) {
      serverLogger.error("Failed to create user in Auth", authError, {
        email: validatedData.email,
        adminId: adminUser.id,
      })
      return NextResponse.json(
        { error: authError.message || "Failed to create user" },
        { status: 400 }
      )
    }

    if (!authData?.user) {
      return NextResponse.json(
        { error: "User creation failed" },
        { status: 500 }
      )
    }

    // For department_head role, department is required
    if (validatedData.role === "department_head" && !validatedData.department) {
      // Try to clean up auth user
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id)
      return NextResponse.json(
        { 
          error: "Department is required for department head users",
          code: "DEPARTMENT_REQUIRED"
        },
        { status: 400 }
      )
    }

    // Create user profile in database
    // Note: password_hash is optional in the schema, Supabase Auth handles passwords
    const userProfileData: any = {
      id: authData.user.id,
      email: validatedData.email,
      first_name: validatedData.firstName,
      last_name: validatedData.lastName,
      role: validatedData.role,
      university_id: adminUniversityId,
      is_active: true,
    }

    // Add optional fields only if provided
    if (validatedData.department) {
      userProfileData.department = validatedData.department
    }
    if (validatedData.studentId) {
      userProfileData.student_id = validatedData.studentId
    }

    const { data: profileData, error: profileError } = await supabaseAdmin
      .from("users")
      .insert(userProfileData)
      .select()
      .single()

    if (profileError) {
      serverLogger.error("Failed to create user profile", profileError, {
        userId: authData.user.id,
        adminId: adminUser.id,
        email: validatedData.email,
        errorMessage: profileError.message,
        errorCode: profileError.code,
        errorDetails: profileError.details,
        errorHint: profileError.hint,
      })
      
      // Attempt to delete the auth user if profile creation fails
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id)
      
      // Provide detailed error message
      let errorMessage = "Failed to create user profile"
      if (profileError.code === "23503") {
        errorMessage = `Invalid university. The selected university does not exist in the system.`
      } else if (profileError.code === "23505") {
        // Check if it's email or student_id constraint
        if (profileError.message?.includes("users_email_key") || profileError.message?.includes("email")) {
          errorMessage = `A user with the email "${validatedData.email}" already exists. Please use a different email address.`
        } else if (profileError.message?.includes("student_id") || profileError.message?.includes("users_student_id_key")) {
          errorMessage = `A student with ID "${validatedData.studentId}" already exists. Please use a different student ID.`
        } else {
          errorMessage = `This email or student ID is already in use. Please use different values.`
        }
      } else if (profileError.code === "23502") {
        errorMessage = `Required field missing: ${profileError.message}. Please fill in all required fields.`
      } else if (profileError.message) {
        errorMessage = profileError.message
      }
      
      return NextResponse.json(
        { 
          error: errorMessage,
          details: profileError.message,
          code: profileError.code,
          hint: profileError.hint || "Check server logs for more details"
        },
        { status: 500 }
      )
    }

    serverLogger.info("User created successfully", {
      userId: authData.user.id,
      email: validatedData.email,
      role: validatedData.role,
      adminId: adminUser.id,
    })

    return NextResponse.json(profileData, { status: 201 })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      )
    }
    return handleApiError(error, { path: "/api/admin/users", operation: "POST" })
  }
}

// PUT - Update user (admin only)
export async function PUT(request: NextRequest) {
  try {
    // Require admin role
    const { user: adminUser } = await requireAuth(request, "admin")

    const body = await request.json()
    const { userId, ...updates } = body

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      )
    }

    const validatedUpdates = updateUserSchema.parse(updates)

    // Get service role key for admin operations
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!serviceRoleKey) {
      serverLogger.error("SUPABASE_SERVICE_ROLE_KEY not configured")
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      )
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (!supabaseUrl) {
      serverLogger.error("NEXT_PUBLIC_SUPABASE_URL not configured")
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      )
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    // Map camelCase payload to snake_case columns
    const updateData: Record<string, any> = {
      updated_at: new Date().toISOString(),
    }
    if (validatedUpdates.email !== undefined) updateData.email = validatedUpdates.email
    if (validatedUpdates.firstName !== undefined) updateData.first_name = validatedUpdates.firstName
    if (validatedUpdates.lastName !== undefined) updateData.last_name = validatedUpdates.lastName
    if (validatedUpdates.role !== undefined) updateData.role = validatedUpdates.role
    if (validatedUpdates.department !== undefined) updateData.department = validatedUpdates.department
    if (validatedUpdates.studentId !== undefined) updateData.student_id = validatedUpdates.studentId
    if (validatedUpdates.is_active !== undefined) updateData.is_active = validatedUpdates.is_active

    // Update user profile in database
    const { data: profileData, error: profileError } = await supabaseAdmin
      .from("users")
      .update(updateData)
      .eq("id", userId)
      .select()
      .single()

    if (profileError) {
      serverLogger.error("Failed to update user profile", profileError, {
        userId,
        adminId: adminUser.id,
      })
      return NextResponse.json(
        { error: "Failed to update user profile" },
        { status: 500 }
      )
    }

    // Update user metadata in Auth if email or role changed
    if (validatedUpdates.email || validatedUpdates.role || validatedUpdates.firstName || validatedUpdates.lastName) {
      const authUpdates: any = {}
      if (validatedUpdates.email) {
        authUpdates.email = validatedUpdates.email
      }
      const metadataUpdates: Record<string, any> = {}
      if (validatedUpdates.role) metadataUpdates.role = validatedUpdates.role
      if (validatedUpdates.firstName) metadataUpdates.first_name = validatedUpdates.firstName
      if (validatedUpdates.lastName) metadataUpdates.last_name = validatedUpdates.lastName
      if (Object.keys(metadataUpdates).length > 0) {
        authUpdates.user_metadata = {
          ...(profileData || {}),
          ...metadataUpdates,
        }
      }

      const { error: authUpdateError } = await supabaseAdmin.auth.admin.updateUserById(
        userId,
        authUpdates
      )

      if (authUpdateError) {
        serverLogger.warn("Failed to update user in Auth", authUpdateError, {
          userId,
          adminId: adminUser.id,
        })
        // Don't fail the request, but log the warning
      }
    }

    serverLogger.info("User updated successfully", {
      userId,
      adminId: adminUser.id,
      updates: Object.keys(validatedUpdates),
    })

    return NextResponse.json(profileData)
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      )
    }
    return handleApiError(error, { path: "/api/admin/users", operation: "PUT" })
  }
}

// DELETE - Delete user (admin only)
export async function DELETE(request: NextRequest) {
  try {
    // Require admin role
    const { user: adminUser } = await requireAuth(request, "admin")

    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      )
    }

    // Prevent admin from deleting themselves
    if (userId === adminUser.id) {
      return NextResponse.json(
        { error: "You cannot delete your own account" },
        { status: 400 }
      )
    }

    // Get service role key for admin operations
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!serviceRoleKey) {
      serverLogger.error("SUPABASE_SERVICE_ROLE_KEY not configured")
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      )
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (!supabaseUrl) {
      serverLogger.error("NEXT_PUBLIC_SUPABASE_URL not configured")
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      )
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    // First, set user as inactive in database (soft delete)
    const { error: softDeleteError } = await supabaseAdmin
      .from("users")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)

    if (softDeleteError) {
      serverLogger.error("Failed to deactivate user", softDeleteError, {
        userId,
        adminId: adminUser.id,
      })
      return NextResponse.json(
        { error: "Failed to deactivate user" },
        { status: 500 }
      )
    }

    // Delete user from Supabase Auth
    const { error: authDeleteError } = await supabaseAdmin.auth.admin.deleteUser(userId)

    if (authDeleteError) {
      serverLogger.error("Failed to delete user from Auth", authDeleteError, {
        userId,
        adminId: adminUser.id,
      })
      // Don't fail the request - user is already deactivated
      serverLogger.warn("User deactivated but Auth deletion failed", {
        userId,
        adminId: adminUser.id,
      })
    }

    serverLogger.info("User deleted successfully", {
      userId,
      adminId: adminUser.id,
    })

    return NextResponse.json({ message: "User deleted successfully" })
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/admin/users", operation: "DELETE" })
  }
}

