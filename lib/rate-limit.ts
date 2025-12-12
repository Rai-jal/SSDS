/**
 * Rate limiting utility for API routes
 * Uses Upstash Redis for distributed rate limiting
 * Falls back to in-memory rate limiting if Upstash is not configured
 */

import { Ratelimit } from "@upstash/ratelimit"
import { Redis } from "@upstash/redis"

// In-memory rate limiter fallback
class MemoryRateLimiter {
  private requests: Map<string, { count: number; resetTime: number }> = new Map()
  private windowMs: number
  private maxRequests: number

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests
    this.windowMs = windowMs
  }

  async limit(identifier: string): Promise<{ success: boolean; limit: number; remaining: number; reset: number }> {
    const now = Date.now()
    const record = this.requests.get(identifier)

    if (!record || now > record.resetTime) {
      // New window
      this.requests.set(identifier, {
        count: 1,
        resetTime: now + this.windowMs,
      })
      return {
        success: true,
        limit: this.maxRequests,
        remaining: this.maxRequests - 1,
        reset: now + this.windowMs,
      }
    }

    if (record.count >= this.maxRequests) {
      return {
        success: false,
        limit: this.maxRequests,
        remaining: 0,
        reset: record.resetTime,
      }
    }

    record.count++
    return {
      success: true,
      limit: this.maxRequests,
      remaining: this.maxRequests - record.count,
      reset: record.resetTime,
    }
  }
}

// Type guard to check if limiter is Ratelimit instance
function isRatelimitInstance(limiter: any): limiter is Ratelimit {
  return limiter && typeof limiter.limit === 'function'
}

// Rate limit configurations per endpoint type
export const rateLimitConfig = {
  // Strict limits for authentication endpoints
  auth: {
    maxRequests: 5,
    windowMs: 15 * 60 * 1000, // 15 minutes
  },
  // Moderate limits for API endpoints
  api: {
    maxRequests: 100,
    windowMs: 60 * 1000, // 1 minute
  },
  // Lenient limits for read operations
  read: {
    maxRequests: 200,
    windowMs: 60 * 1000, // 1 minute
  },
  // Strict limits for write operations
  write: {
    maxRequests: 50,
    windowMs: 60 * 1000, // 1 minute
  },
  // Very strict limits for file uploads
  upload: {
    maxRequests: 10,
    windowMs: 60 * 1000, // 1 minute
  },
} as const

// Initialize Upstash Redis if configured
const isTest = process.env.NODE_ENV === "test"
let redis: Redis | null = null
let ratelimiters: Map<string, Ratelimit | MemoryRateLimiter> = new Map()

try {
  const upstashRedisUrl = process.env.UPSTASH_REDIS_REST_URL
  const upstashRedisToken = process.env.UPSTASH_REDIS_REST_TOKEN

  if (!isTest && upstashRedisUrl && upstashRedisToken) {
    redis = new Redis({
      url: upstashRedisUrl,
      token: upstashRedisToken,
    })
    console.log("✅ Rate limiting: Using Upstash Redis")
  } else {
    if (!isTest && process.env.NODE_ENV === "production") {
      throw new Error(
        "Upstash Redis environment variables are required in production for distributed rate limiting."
      )
    }
    // In tests (or when not configured), use in-memory fallback
    if (!isTest) {
      console.warn("⚠️ Rate limiting: Upstash Redis not configured, using in-memory fallback (dev only)")
    }
  }
} catch (error) {
  if (!isTest && process.env.NODE_ENV === "production") {
    throw error
  }
  console.warn("⚠️ Rate limiting: Failed to initialize Upstash Redis, using in-memory fallback", error)
}

/**
 * Get or create a rate limiter for a specific configuration
 */
function getRateLimiter(
  type: keyof typeof rateLimitConfig
): Ratelimit | MemoryRateLimiter {
  if (ratelimiters.has(type)) {
    return ratelimiters.get(type)!
  }

  const config = rateLimitConfig[type]

  let limiter: Ratelimit | MemoryRateLimiter

  if (redis) {
    // Use Upstash Redis for distributed rate limiting
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(config.maxRequests, `${config.windowMs} ms`),
      analytics: true,
      prefix: `@aplus/ratelimit/${type}`,
    })
  } else {
    // Fallback to in-memory rate limiting
    limiter = new MemoryRateLimiter(config.maxRequests, config.windowMs)
  }

  ratelimiters.set(type, limiter)
  return limiter
}

/**
 * Rate limit middleware for API routes
 * 
 * @param request - Next.js request object
 * @param type - Rate limit configuration type
 * @param identifier - Optional custom identifier (defaults to IP address)
 * @returns Rate limit result or null if limit exceeded
 */
export async function rateLimit(
  request: Request,
  type: keyof typeof rateLimitConfig = "api",
  identifier?: string
): Promise<{ success: boolean; limit: number; remaining: number; reset: number } | null> {
  const limiter = getRateLimiter(type)

  // Get identifier (IP address or custom)
  const id = identifier || getClientIdentifier(request)

  try {
    let result: { success: boolean; limit: number; remaining: number; reset: number }
    
    if (isRatelimitInstance(limiter)) {
      // Upstash Ratelimit returns different format
      const ratelimitResult = await limiter.limit(id)
      result = {
        success: ratelimitResult.success,
        limit: ratelimitResult.limit,
        remaining: ratelimitResult.remaining,
        reset: ratelimitResult.reset,
      }
    } else {
      // Memory limiter
      result = await limiter.limit(id)
    }

    return result
  } catch (error) {
    console.error("Rate limiting error:", error)
    // On error, allow the request (fail open)
    return { success: true, limit: 1000, remaining: 1000, reset: Date.now() + 60000 }
  }
}

/**
 * Get client identifier from request
 */
function getClientIdentifier(request: Request): string {
  // Try to get IP from various headers
  const forwarded = request.headers.get("x-forwarded-for")
  const realIp = request.headers.get("x-real-ip")
  const cfConnectingIp = request.headers.get("cf-connecting-ip")

  const ip = forwarded?.split(",")[0] || realIp || cfConnectingIp || "unknown"

  // In production, you might want to combine IP with user ID if authenticated
  return ip
}

/**
 * Create rate limit headers for response
 */
export function createRateLimitHeaders(result: {
  success: boolean
  limit: number
  remaining: number
  reset: number
}): Record<string, string> {
  return {
    "X-RateLimit-Limit": result.limit.toString(),
    "X-RateLimit-Remaining": result.remaining.toString(),
    "X-RateLimit-Reset": new Date(result.reset).toISOString(),
  }
}

/**
 * Rate limit wrapper for API routes
 * Returns 429 if rate limit exceeded
 */
export async function withRateLimit<T>(
  request: Request,
  type: keyof typeof rateLimitConfig,
  handler: () => Promise<T>
): Promise<T | Response> {
  const result = await rateLimit(request, type)

  if (!result) {
    return new Response(
      JSON.stringify({ error: "Rate limit check failed" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    )
  }

  if (!result.success) {
    return new Response(
      JSON.stringify({
        error: "Too many requests",
        message: "Rate limit exceeded. Please try again later.",
        retryAfter: Math.ceil((result.reset - Date.now()) / 1000),
      }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          ...createRateLimitHeaders(result),
          "Retry-After": Math.ceil((result.reset - Date.now()) / 1000).toString(),
        },
      }
    )
  }

  return handler()
}

