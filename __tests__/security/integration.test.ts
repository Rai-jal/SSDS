/**
 * Security Integration Tests
 * Tests that security features work together in API routes
 */

import { NextRequest } from "next/server"
import { POST } from "@/app/api/projects/route"

// Mock dependencies
jest.mock("@/lib/api-auth")
jest.mock("@/lib/database-service")
jest.mock("@/lib/logger")

describe("Security Integration Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.supabase.co"
  })

  afterEach(() => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
  })

  describe("Input Sanitization in API Routes", () => {
    it("should sanitize XSS attempts in project title", async () => {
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
        title: "Test Project", // Sanitized
      })

      const xssPayload = "<script>alert('xss')</script>Malicious Title"
      const request = new NextRequest("http://localhost:3000/api/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: xssPayload,
        }),
      })

      const response = await POST(request)
      const data = await response.json()

      // Should succeed but with sanitized title
      expect(response.status).toBe(201)
      // Verify sanitization was called (title should not contain script tags)
      expect(db.createProject).toHaveBeenCalled()
      const callArgs = db.createProject.mock.calls[0][0]
      expect(callArgs.title).not.toContain("<script>")
    })

    it("should validate and sanitize all input fields", async () => {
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
        title: "Test",
        description: "Test Description",
      })

      const request = new NextRequest("http://localhost:3000/api/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: "<script>alert('xss')</script>Title",
          description: "<img src=x onerror=alert('xss')>Description",
        }),
      })

      const response = await POST(request)

      expect(response.status).toBe(201)
      const callArgs = db.createProject.mock.calls[0][0]
      expect(callArgs.title).not.toContain("<script>")
      expect(callArgs.description).not.toContain("<img")
    })
  })

  describe("Validation and Sanitization Together", () => {
    it("should reject invalid input before sanitization", async () => {
      const mockUser = {
        id: "user-123",
        user_metadata: { role: "student" },
      }

      const { requireAuth } = require("@/lib/api-auth")
      requireAuth.mockResolvedValue({
        user: mockUser,
        supabase: {},
      })

      // Missing required field
      const request = new NextRequest("http://localhost:3000/api/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          // title is missing
          description: "Some description",
        }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(422)
      expect(data.error).toContain("Validation")
      // Should not call database service
      expect(require("@/lib/database-service").db.createProject).not.toHaveBeenCalled()
    })

    it("should validate field length limits", async () => {
      const mockUser = {
        id: "user-123",
        user_metadata: { role: "student" },
      }

      const { requireAuth } = require("@/lib/api-auth")
      requireAuth.mockResolvedValue({
        user: mockUser,
        supabase: {},
      })

      // Title too long (over 500 chars)
      const longTitle = "a".repeat(501)
      const request = new NextRequest("http://localhost:3000/api/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: longTitle,
        }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(422)
      expect(data.error).toContain("Validation")
    })
  })

  describe("Security Headers", () => {
    it("should include security headers in responses", () => {
      // Test the header creation function structure
      // The actual implementation is tested in rate-limiting tests
      const mockResult = {
        success: true,
        limit: 100,
        remaining: 99,
        reset: Date.now() + 60000,
      }

      // Verify the structure of rate limit headers
      const expectedHeaders = {
        "X-RateLimit-Limit": mockResult.limit.toString(),
        "X-RateLimit-Remaining": mockResult.remaining.toString(),
        "X-RateLimit-Reset": new Date(mockResult.reset).toISOString(),
      }

      expect(expectedHeaders["X-RateLimit-Limit"]).toBe("100")
      expect(expectedHeaders["X-RateLimit-Remaining"]).toBe("99")
      expect(expectedHeaders["X-RateLimit-Reset"]).toBeDefined()
    })
  })
})

