/**
 * Input sanitization utilities
 * Prevents XSS attacks and validates user inputs
 */

import DOMPurify from "isomorphic-dompurify"

// isomorphic-dompurify hands back an environment-aware DOMPurify instance

/**
 * Sanitize HTML content to prevent XSS
 */
export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ["p", "br", "strong", "em", "u", "ul", "ol", "li", "h1", "h2", "h3", "h4", "h5", "h6"],
    ALLOWED_ATTR: [],
  })
}

/**
 * Sanitize plain text (removes HTML tags)
 */
export function sanitizeText(text: string): string {
  return DOMPurify.sanitize(text, { ALLOWED_TAGS: [] })
}

/**
 * Sanitize object recursively
 */
export function sanitizeObject<T>(obj: T): T {
  if (typeof obj === "string") {
    return sanitizeText(obj) as unknown as T
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObject(item)) as unknown as T
  }

  if (obj && typeof obj === "object") {
    const sanitized = {} as T
    for (const [key, value] of Object.entries(obj)) {
      ;(sanitized as any)[key] = sanitizeObject(value)
    }
    return sanitized
  }

  return obj
}

/**
 * Validate and sanitize file upload
 */
export function validateFileUpload(file: File): { valid: boolean; error?: string } {
  // Check file size (max 10MB)
  const maxSize = 10 * 1024 * 1024 // 10MB
  if (file.size > maxSize) {
    return { valid: false, error: "File size exceeds 10MB limit" }
  }

  // Check file type
  const allowedTypes = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
    "text/markdown",
  ]

  if (!allowedTypes.includes(file.type)) {
    return { valid: false, error: "File type not allowed" }
  }

  // Check file extension
  const allowedExtensions = [".pdf", ".doc", ".docx", ".txt", ".md"]
  const extension = file.name.toLowerCase().substring(file.name.lastIndexOf("."))

  if (!allowedExtensions.includes(extension)) {
    return { valid: false, error: "File extension not allowed" }
  }

  return { valid: true }
}

/**
 * Sanitize filename to prevent path traversal
 */
export function sanitizeFilename(filename: string): string {
  // Remove path separators and dangerous characters
  return filename
    .replace(/[\/\\]/g, "_")
    .replace(/[<>:"|?*]/g, "_")
    .replace(/\.\./g, "_")
    .trim()
}

/**
 * Validate email format
 */
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * Validate URL format
 */
export function validateUrl(url: string): boolean {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}

/**
 * Sanitize SQL input (basic protection, use parameterized queries!)
 * This is a last resort - always use parameterized queries with Supabase
 */
export function sanitizeSqlInput(input: string): string {
  // Remove SQL injection patterns
  return input
    .replace(/['";\\]/g, "")
    .replace(/--/g, "")
    .replace(/\/\*/g, "")
    .replace(/\*\//g, "")
}

