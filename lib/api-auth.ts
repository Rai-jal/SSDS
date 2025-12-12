import { NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import type { User, SupabaseClient } from "@supabase/supabase-js"
import { serverLogger } from "./logger"

/**
 * Authentication result from API auth guard
 */
export interface AuthResult {
  user: User
  supabase: SupabaseClient
}

/**
 * Create Supabase client from request cookies (for API routes)
 * This is needed because API routes can't use cookies() from next/headers
 * The middleware handles cookie setting, so we only need to read them here
 */
function createSupabaseClientFromRequest(request: NextRequest): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Supabase environment variables are not configured")
  }

  // In API routes, we read cookies from the request
  // Cookie setting is handled by the middleware
  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll().map((cookie) => ({
          name: cookie.name,
          value: cookie.value,
        }))
      },
      setAll() {
        // Cookie setting is handled by middleware
        // This is a no-op in API routes
      },
    },
  })
}

/**
 * Reusable authentication guard for API routes
 * Returns authenticated user and supabase client, or throws an error response
 * 
 * @param request - Next.js request object
 * @param requiredRole - Optional role requirement (admin, supervisor, student)
 * @returns AuthResult with user and supabase client
 * @throws NextResponse with 401/403 status if authentication fails
 */
export async function requireAuth(
  request: NextRequest,
  requiredRole?: "admin" | "supervisor" | "student" | "department_head"
): Promise<AuthResult> {
  const supabase = createSupabaseClientFromRequest(request)

  // Get authenticated user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  // Check authentication
  if (authError || !user) {
    serverLogger.warn("Unauthorized API request", { 
      path: request.nextUrl.pathname,
      authError: authError?.message,
      hasUser: !!user
    })
    throw NextResponse.json(
      { 
        error: "Unauthorized",
        message: authError?.message || "Authentication required. Please log in.",
        details: "No valid session found. Please refresh the page and log in again."
      },
      { status: 401 }
    )
  }

  // Check role requirement if specified
  if (requiredRole) {
    // First check user_metadata
    let userRole = user.user_metadata?.role
    
    // If not in user_metadata, check the database
    if (!userRole || !["admin", "supervisor", "student", "department_head"].includes(userRole)) {
      const { data: userData, error: dbError } = await supabase
        .from("users")
        .select("role")
        .eq("id", user.id)
        .maybeSingle()
      
      if (dbError) {
        serverLogger.warn("Failed to fetch user role from database", {
          userId: user.id,
          error: dbError.message,
          code: dbError.code
        })
        // If we can't fetch from DB and metadata doesn't have valid role, deny access
        if (!userRole || !["admin", "supervisor", "student", "department_head"].includes(userRole)) {
          throw NextResponse.json(
            { 
              error: "Forbidden",
              message: `Unable to verify your role. Please contact an administrator.`,
              details: `Required role: ${requiredRole}, but could not fetch your role from the database.`,
              hint: "Your user profile may not exist in the users table. Please ensure your account is properly set up."
            },
            { status: 403 }
          )
        }
      } else if (userData && userData.role) {
        userRole = userData.role
      }
    }
    
    // Normalize role (lowercase, trim)
    userRole = userRole?.toLowerCase().trim()
    const normalizedRequiredRole = requiredRole.toLowerCase().trim()
    
    if (!userRole || userRole !== normalizedRequiredRole) {
      serverLogger.warn("Forbidden API request - role mismatch", {
        path: request.nextUrl.pathname,
        requiredRole: normalizedRequiredRole,
        userRole: userRole || "none",
        userId: user.id,
        userEmail: user.email,
        userMetadataRole: user.user_metadata?.role,
      })
      throw NextResponse.json(
        { 
          error: "Forbidden",
          message: `Access denied. Required role: ${requiredRole}, your role: ${userRole || "none"}`,
          details: "You don't have the required permissions to access this resource.",
          hint: userRole ? 
            `Your account has role "${userRole}" but this endpoint requires "${requiredRole}". Please contact an administrator if you believe this is an error.` :
            `Your account role could not be determined. Please ensure your profile exists in the system and has a valid role assigned.`
        },
        { status: 403 }
      )
    }
  }

  return { user, supabase }
}

/**
 * Optional authentication - returns user if authenticated, null otherwise
 * Does not throw errors, useful for routes that work with or without auth
 */
export async function optionalAuth(
  request: NextRequest
): Promise<{ user: User | null; supabase: SupabaseClient }> {
  const supabase = createSupabaseClientFromRequest(request)

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { user: null, supabase }
  }

  return { user, supabase }
}

