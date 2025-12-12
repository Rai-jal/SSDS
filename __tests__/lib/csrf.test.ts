/**
 * CSRF protection tests
 * Tests CSRF token generation and validation
 */

import {
  generateCsrfToken,
  verifyCsrfToken,
  requiresCsrfProtection,
} from "@/lib/csrf"
import { NextRequest } from "next/server"

describe("CSRF Protection", () => {
  it("should generate a valid CSRF token", async () => {
    const token = await generateCsrfToken()
    expect(token).toBeTruthy()
    expect(typeof token).toBe("string")
    expect(token.split(".").length).toBe(2) // token.signature format
  })

  it("should verify a valid CSRF token", async () => {
    const token = await generateCsrfToken()
    const isValid = await verifyCsrfToken(token)
    expect(isValid).toBe(true)
  })

  it("should reject an invalid CSRF token", async () => {
    const isValid = await verifyCsrfToken("invalid.token.here")
    expect(isValid).toBe(false)
  })

  it("should require CSRF protection for POST requests", () => {
    const request = new NextRequest("http://localhost:3000/api/projects", {
      method: "POST",
    })
    expect(requiresCsrfProtection(request)).toBe(true)
  })

  it("should not require CSRF protection for GET requests", () => {
    const request = new NextRequest("http://localhost:3000/api/projects", {
      method: "GET",
    })
    expect(requiresCsrfProtection(request)).toBe(false)
  })

  it("should not require CSRF protection for HEAD requests", () => {
    const request = new NextRequest("http://localhost:3000/api/projects", {
      method: "HEAD",
    })
    expect(requiresCsrfProtection(request)).toBe(false)
  })
})

