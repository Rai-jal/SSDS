import { NextResponse } from "next/server"
import * as Sentry from "@sentry/nextjs"
import { serverLogger } from "./logger"

/**
 * Standard API error response format
 */
export interface ApiErrorResponse {
  error: string
  message?: string
  statusCode: number
  details?: unknown
}

/**
 * Custom API Error class for consistent error handling
 */
export class ApiError extends Error {
  statusCode: number
  details?: unknown

  constructor(message: string, statusCode: number = 500, details?: unknown) {
    super(message)
    this.name = "ApiError"
    this.statusCode = statusCode
    this.details = details
    Error.captureStackTrace(this, this.constructor)
  }
}

/**
 * Create a standardized API error response
 */
export function createApiError(
  message: string,
  statusCode: number = 500,
  details?: unknown
): NextResponse<ApiErrorResponse> {
  const errorResponse: ApiErrorResponse = {
    error: getErrorName(statusCode),
    message,
    statusCode,
    ...(details && { details }),
  }

  return NextResponse.json(errorResponse, { status: statusCode })
}

/**
 * Get user-friendly error name based on status code
 */
function getErrorName(statusCode: number): string {
  const errorMap: Record<number, string> = {
    400: "Bad Request",
    401: "Unauthorized",
    403: "Forbidden",
    404: "Not Found",
    409: "Conflict",
    422: "Validation Error",
    429: "Too Many Requests",
    500: "Internal Server Error",
    502: "Bad Gateway",
    503: "Service Unavailable",
  }

  return errorMap[statusCode] || "Error"
}

/**
 * Handle errors in API routes with proper logging and user-friendly responses
 * 
 * @param error - The error that occurred
 * @param context - Additional context (e.g., route path, user ID)
 * @returns NextResponse with appropriate error message
 */
export function handleApiError(
  error: unknown,
  context?: { path?: string; userId?: string; operation?: string }
): NextResponse<ApiErrorResponse> {
  // If it's already an ApiError, use it
  if (error instanceof ApiError) {
    serverLogger.error(
      `API Error [${context?.path || "unknown"}]`,
      error,
      { statusCode: error.statusCode, context }
    )
    
    // Send to Sentry for server errors (500+)
    if (error.statusCode >= 500) {
      Sentry.captureException(error, {
        tags: {
          path: context?.path,
          operation: context?.operation,
        },
        user: context?.userId ? { id: context.userId } : undefined,
      })
    }
    
    return createApiError(error.message, error.statusCode, error.details)
  }

  // If it's a NextResponse (from requireAuth), return it directly
  if (error instanceof NextResponse) {
    return error
  }

  // Handle known error types
  if (error instanceof Error) {
    // Database/validation errors
    if (error.message.includes("violates") || error.message.includes("constraint")) {
      serverLogger.error(
        `Database Error [${context?.path || "unknown"}]`,
        error,
        context
      )
      return createApiError(
        "A database constraint was violated. Please check your input.",
        400
      )
    }

    // Authentication errors
    if (error.message.includes("JWT") || error.message.includes("token")) {
      serverLogger.warn(
        `Authentication Error [${context?.path || "unknown"}]`,
        { error: error.message, context }
      )
      return createApiError("Authentication failed", 401)
    }

    // Generic error with message
    serverLogger.error(
      `API Error [${context?.path || "unknown"}]`,
      error,
      context
    )
    return createApiError(
      "An error occurred processing your request",
      500
    )
  }

  // Unknown error type
  serverLogger.error(
    `Unknown API Error [${context?.path || "unknown"}]`,
    error,
    context
  )
  
  // Send to Sentry
  Sentry.captureException(error instanceof Error ? error : new Error(String(error)), {
    tags: {
      path: context?.path,
      operation: context?.operation,
    },
    user: context?.userId ? { id: context.userId } : undefined,
  })
  
  return createApiError(
    "An unexpected error occurred",
    500
  )
}

/**
 * Validation error helper
 */
export function createValidationError(
  field: string,
  message: string
): NextResponse<ApiErrorResponse> {
  return createApiError(
    `Validation failed: ${message}`,
    422,
    { field, message }
  )
}

/**
 * Not found error helper
 */
export function createNotFoundError(
  resource: string
): NextResponse<ApiErrorResponse> {
  return createApiError(
    `${resource} not found`,
    404
  )
}

/**
 * Unauthorized error helper
 */
export function createUnauthorizedError(
  message: string = "Unauthorized"
): NextResponse<ApiErrorResponse> {
  return createApiError(message, 401)
}

/**
 * Forbidden error helper
 */
export function createForbiddenError(
  message: string = "Forbidden"
): NextResponse<ApiErrorResponse> {
  return createApiError(message, 403)
}

