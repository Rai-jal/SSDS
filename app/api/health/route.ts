import { NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

// Simple health check endpoint
export async function GET(request: NextRequest) {
  try {
    // Check database connectivity
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json(
        { status: "error", message: "Database configuration missing" },
        { status: 503 }
      )
    }

    // Try to create a Supabase client and ping the database
    const cookieStore = await cookies()
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll() {},
      },
    })

    // Simple query to check database connectivity
    const { error } = await supabase.from("users").select("id").limit(1)

    if (error) {
      return NextResponse.json(
        { status: "error", message: "Database connection failed", error: error.message },
        { status: 503 }
      )
    }

    return NextResponse.json({
      status: "healthy",
      timestamp: new Date().toISOString(),
      services: {
        database: "operational",
        authentication: "operational",
      },
    })
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 503 }
    )
  }
}

