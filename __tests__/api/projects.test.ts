/**
 * Projects API tests
 * Tests project creation, retrieval, and authorization
 */

import { NextRequest } from "next/server"
import { GET, POST } from "@/app/api/projects/route"

// Mock dependencies
jest.mock("@/lib/api-auth")
jest.mock("@/lib/database-service")
jest.mock("@/lib/logger")

describe("Projects API", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    // Set Supabase URL so it doesn't use preview mode
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.supabase.co"
  })
  
  afterEach(() => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
  })

  describe("GET /api/projects", () => {
    it("should require authentication", async () => {
      const { requireAuth } = require("@/lib/api-auth")
      const { NextResponse } = require("next/server")
      requireAuth.mockRejectedValue(
        NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      )

      const request = new NextRequest("http://localhost:3000/api/projects")
      const response = await GET(request)

      expect(response.status).toBe(401)
    })

    it("should return projects for authenticated user", async () => {
      const mockUser = {
        id: "user-123",
        user_metadata: { role: "student" },
      }

      const mockProjects = [
        {
          id: "project-1",
          title: "Test Project",
          student_id: "user-123",
        },
      ]

      const { requireAuth } = require("@/lib/api-auth")
      requireAuth.mockResolvedValue({
        user: mockUser,
        supabase: {},
      })

      const { db } = require("@/lib/database-service")
      db.getProjectsByUser.mockResolvedValue(mockProjects)

      const request = new NextRequest("http://localhost:3000/api/projects")
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(Array.isArray(data)).toBe(true)
      expect(data.length).toBeGreaterThan(0)
    })
  })

  describe("POST /api/projects", () => {
    it("should validate required fields", async () => {
      const mockUser = {
        id: "user-123",
        user_metadata: { role: "student" },
      }

      const { requireAuth } = require("@/lib/api-auth")
      requireAuth.mockResolvedValue({
        user: mockUser,
        supabase: {},
      })

      // Create a proper request with body
      const requestInit = {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}), // Missing title
      }
      const request = new NextRequest("http://localhost:3000/api/projects", requestInit)

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(422)
      expect(data.error).toContain("Validation")
    })

    it("should sanitize input data", async () => {
      const mockUser = {
        id: "user-123",
        user_metadata: { role: "student" },
      }

      const { requireAuth } = require("@/lib/api-auth")
      requireAuth.mockResolvedValue({
        user: mockUser,
        supabase: {},
      })

      const { db } = require("@/lib/database-service")
      db.createProject.mockResolvedValue({
        id: "project-1",
        title: "Test Project",
      })

      // Create a proper request with body
      const requestInit = {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: "<script>alert('xss')</script>Test Project",
        }),
      }
      const request = new NextRequest("http://localhost:3000/api/projects", requestInit)

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(201)
      // Verify that the title was sanitized (no script tags)
      expect(data.title).not.toContain("<script>")
    })
  })
})

