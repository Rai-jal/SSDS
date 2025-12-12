/**
 * Authentication API tests
 * Tests the authentication flow and security
 */

import { NextRequest } from "next/server"
import { GET as getUserRoute } from "@/app/api/auth/user/route"

// Mock the auth module
jest.mock("@/lib/api-auth", () => ({
  requireAuth: jest.fn(),
}))

// Mock Supabase
jest.mock("@/lib/supabase-server", () => ({
  createServerSupabaseClient: jest.fn(),
}))

describe("Authentication API", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    // Set Supabase URL so it doesn't use preview mode
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.supabase.co"
  })
  
  afterEach(() => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
  })

  describe("GET /api/auth/user", () => {
    it("should return 401 when not authenticated", async () => {
      const { requireAuth } = require("@/lib/api-auth")
      const { NextResponse } = require("next/server")
      requireAuth.mockRejectedValue(
        NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      )

      const request = new NextRequest("http://localhost:3000/api/auth/user")
      const response = await getUserRoute(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe("Unauthorized")
    })

    it("should return user data when authenticated", async () => {
      const mockUser = {
        id: "user-123",
        email: "test@example.com",
        user_metadata: { role: "student" },
      }

      const mockProfile = {
        id: "user-123",
        email: "test@example.com",
        role: "student",
        first_name: "Test",
        last_name: "User",
      }

      const mockSupabase = {
        from: jest.fn(() => ({
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn(() => ({
                data: mockProfile,
                error: null,
              })),
              maybeSingle: jest.fn(() => ({
                data: mockProfile,
                error: null,
              })),
            })),
          })),
        })),
      }

      const { requireAuth } = require("@/lib/api-auth")
      requireAuth.mockResolvedValue({
        user: mockUser,
        supabase: mockSupabase,
      })

      const request = new NextRequest("http://localhost:3000/api/auth/user")
      const response = await getUserRoute(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.id).toBe(mockUser.id)
      expect(data.email).toBe(mockUser.email)
    })
  })
})

