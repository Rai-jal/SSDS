import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { serverLogger } from "@/lib/logger"

export async function GET(_request: NextRequest) {
  try {
    // Check if we're in preview mode
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (!url) {
      // Return mock user data for preview
      return NextResponse.json({
        id: "mock-user-id",
        email: "demo@cu.sl",
        role: "student",
        first_name: "Demo",
        last_name: "User",
      })
    }

    // Require authentication
    const { user, supabase } = await requireAuth(_request)

    // Get user profile from database - try by ID first, then email
    let { data: profile, error: profileError } = await supabase
      .from("users")
      .select("*")
      .eq("id", user.id)
      .maybeSingle()

    // If not found by ID, try by email
    if (profileError || !profile) {
      const { data: profileByEmail, error: emailError } = await supabase
        .from("users")
        .select("*")
        .eq("email", user.email)
        .maybeSingle()
      
      if (profileByEmail) {
        profile = profileByEmail
        profileError = null
      } else if (emailError) {
        profileError = emailError
      }
    }

    if (profileError) {
      serverLogger.error("Error fetching user profile", profileError, {
        userId: user.id,
        userEmail: user.email,
      })
      return NextResponse.json({ 
        error: "User profile not found",
        hint: "Your profile may not exist in the users table. Please contact an administrator to set up your account."
      }, { status: 404 })
    }

    if (!profile) {
      serverLogger.warn("User profile not found in database", {
        userId: user.id,
        userEmail: user.email,
      })
      return NextResponse.json({ 
        error: "User profile not found",
        hint: "Your account exists but your profile is missing. Please contact an administrator."
      }, { status: 404 })
    }

    return NextResponse.json(profile)
  } catch (error) {
    // If it's a NextResponse (from requireAuth), return it directly
    if (error instanceof NextResponse) {
      return error
    }
    serverLogger.apiError("/api/auth/user", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
