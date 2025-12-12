/**
 * CSRF Protection Security Tests
 * Tests that CSRF protection is properly enforced
 */

import { NextRequest } from "next/server"
import {
  generateCsrfToken,
  verifyCsrfToken,
  requiresCsrfProtection,
  validateCsrfToken,
} from "@/lib/csrf"

describe("CSRF Protection Security", () => {
  describe("CSRF Token Generation", () => {
    it("should generate valid CSRF tokens", async () => {
      const token = await generateCsrfToken()
      expect(token).toBeTruthy()
      expect(typeof token).toBe("string")
      expect(token.split(".").length).toBe(2) // token.signature format
    })

    it("should generate unique tokens", async () => {
      const token1 = await generateCsrfToken()
      const token2 = await generateCsrfToken()
      expect(token1).not.toBe(token2)
    })
  })

  describe("CSRF Token Validation", () => {
    it("should verify valid CSRF tokens", async () => {
      const token = await generateCsrfToken()
      const isValid = await verifyCsrfToken(token)
      expect(isValid).toBe(true)
    })

    it("should reject invalid CSRF tokens", async () => {
      const isValid = await verifyCsrfToken("invalid.token.here")
      expect(isValid).toBe(false)
    })

    it("should reject tampered CSRF tokens", async () => {
      const token = await generateCsrfToken()
      const [tokenPart] = token.split(".")
      const tamperedToken = `${tokenPart}.tampered-signature`
      const isValid = await verifyCsrfToken(tamperedToken)
      expect(isValid).toBe(false)
    })

    it("should reject malformed CSRF tokens", async () => {
      expect(await verifyCsrfToken("")).toBe(false)
      expect(await verifyCsrfToken("no-dot")).toBe(false)
      expect(await verifyCsrfToken("only.one")).toBe(false)
    })
  })

  describe("CSRF Protection Requirements", () => {
    it("should require CSRF protection for POST requests", () => {
      const request = new NextRequest("http://localhost:3000/api/projects", {
        method: "POST",
      })
      expect(requiresCsrfProtection(request)).toBe(true)
    })

    it("should require CSRF protection for PUT requests", () => {
      const request = new NextRequest("http://localhost:3000/api/projects/123", {
        method: "PUT",
      })
      expect(requiresCsrfProtection(request)).toBe(true)
    })

    it("should require CSRF protection for DELETE requests", () => {
      const request = new NextRequest("http://localhost:3000/api/projects/123", {
        method: "DELETE",
      })
      expect(requiresCsrfProtection(request)).toBe(true)
    })

    it("should NOT require CSRF protection for GET requests", () => {
      const request = new NextRequest("http://localhost:3000/api/projects", {
        method: "GET",
      })
      expect(requiresCsrfProtection(request)).toBe(false)
    })

    it("should NOT require CSRF protection for HEAD requests", () => {
      const request = new NextRequest("http://localhost:3000/api/projects", {
        method: "HEAD",
      })
      expect(requiresCsrfProtection(request)).toBe(false)
    })

    it("should NOT require CSRF protection for OPTIONS requests", () => {
      const request = new NextRequest("http://localhost:3000/api/projects", {
        method: "OPTIONS",
      })
      expect(requiresCsrfProtection(request)).toBe(false)
    })
  })

  describe("CSRF Token Validation from Request", () => {
    it("should validate CSRF token from header", async () => {
      const token = await generateCsrfToken()
      const request = new NextRequest("http://localhost:3000/api/projects", {
        method: "POST",
        headers: {
          "X-CSRF-Token": token,
        },
      })

      const isValid = await validateCsrfToken(request)
      expect(isValid).toBe(true)
    })

    it("should reject request without CSRF token", async () => {
      const request = new NextRequest("http://localhost:3000/api/projects", {
        method: "POST",
      })

      const isValid = await validateCsrfToken(request)
      expect(isValid).toBe(false)
    })

    it("should reject request with invalid CSRF token", async () => {
      const request = new NextRequest("http://localhost:3000/api/projects", {
        method: "POST",
        headers: {
          "X-CSRF-Token": "invalid-token",
        },
      })

      const isValid = await validateCsrfToken(request)
      expect(isValid).toBe(false)
    })
  })

  describe("CSRF Error Response", () => {
    it("should create proper CSRF error response", () => {
      const { createCsrfErrorResponse } = require("@/lib/csrf")
      const response = createCsrfErrorResponse()

      expect(response.status).toBe(403)
      expect(response.headers.get("Content-Type")).toBe("application/json")
    })
  })
})

