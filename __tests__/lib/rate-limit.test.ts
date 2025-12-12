/**
 * Rate limiting tests
 * Tests rate limiting functionality
 */

import { rateLimit, rateLimitConfig } from "@/lib/rate-limit"

// Mock Upstash Redis
jest.mock("@upstash/redis", () => ({
  Redis: jest.fn(),
}))

describe("Rate Limiting", () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it("should have correct rate limit configurations", () => {
    expect(rateLimitConfig.auth.maxRequests).toBe(5)
    expect(rateLimitConfig.api.maxRequests).toBe(100)
    expect(rateLimitConfig.read.maxRequests).toBe(200)
    expect(rateLimitConfig.write.maxRequests).toBe(50)
    expect(rateLimitConfig.upload.maxRequests).toBe(10)
  })

  it("should allow requests within rate limit", async () => {
    const request = new Request("http://localhost:3000/api/projects")
    const result = await rateLimit(request, "api")

    expect(result).not.toBeNull()
    expect(result?.success).toBe(true)
    expect(result?.limit).toBeGreaterThan(0)
  })

  it("should use in-memory fallback when Redis is not configured", async () => {
    // Clear environment variables
    const originalUrl = process.env.UPSTASH_REDIS_REST_URL
    const originalToken = process.env.UPSTASH_REDIS_REST_TOKEN
    delete process.env.UPSTASH_REDIS_REST_URL
    delete process.env.UPSTASH_REDIS_REST_TOKEN

    const request = new Request("http://localhost:3000/api/projects")
    const result = await rateLimit(request, "api")

    // Should still work with in-memory fallback
    expect(result).not.toBeNull()

    // Restore environment variables
    if (originalUrl) process.env.UPSTASH_REDIS_REST_URL = originalUrl
    if (originalToken) process.env.UPSTASH_REDIS_REST_TOKEN = originalToken
  })
})

