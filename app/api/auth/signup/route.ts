import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { serverLogger } from "@/lib/logger"

export async function POST(request: NextRequest) {
  try {
    const { firstName, lastName, email, password, role, studentId, department } = await request.json()

    serverLogger.debug("Signup request", { email, role, department })

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!serviceRoleKey) {
      serverLogger.error("SUPABASE_SERVICE_ROLE_KEY not found")
      return NextResponse.json(
        { message: "Service configuration error" },
        { status: 500 }
      )
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      serviceRoleKey
    )

    // Create user in Supabase Auth using Admin API
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Set to false if you want to require email confirmation
      user_metadata: {
        first_name: firstName,
        last_name: lastName,
        role: role,
        department: department,
        student_id: studentId,
      },
    })

    if (authError) {
      serverLogger.error("Admin createUser failed", authError, { email })
      return NextResponse.json(
        { message: authError.message },
        { status: 400 }
      )
    }

    if (authData?.user) {
      // Insert user data into the users table using service role
      const { error: profileError } = await supabaseAdmin
        .from("users")
        .insert({
          id: authData.user.id,
          email: email,
          first_name: firstName,
          last_name: lastName,
          role: role,
          department: department,
          student_id: studentId,
          university_id: "550e8400-e29b-41d4-a716-446655440001", // Default to Central University
        })

      if (profileError) {
        serverLogger.error("Profile creation error", profileError, { userId: authData.user.id })
        // Don't fail the signup if profile creation fails
      } else {
        serverLogger.debug("User profile created successfully", { userId: authData.user.id })
      }

      return NextResponse.json(
        { message: "User created successfully" },
        { status: 201 }
      )
    }

    return NextResponse.json(
      { message: "User creation failed" },
      { status: 500 }
    )
  } catch (error) {
    serverLogger.apiError("/api/auth/signup", error)
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    )
  }
} 