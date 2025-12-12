/**
 * Client-side CSRF token utilities
 * For use in React components and client-side code
 */

"use client"

/**
 * Get CSRF token from cookie
 */
export function getCsrfToken(): string | null {
  if (typeof document === "undefined") {
    return null
  }

  const cookies = document.cookie.split(";")
  // Try both possible cookie names
  const csrfCookie = cookies.find(
    (cookie) =>
      cookie.trim().startsWith("x-csrf-token=") || cookie.trim().startsWith("csrf-token=")
  )

  if (csrfCookie) {
    return csrfCookie.split("=")[1].trim()
  }

  return null
}

/**
 * Add CSRF token to fetch request headers
 */
export function addCsrfTokenToHeaders(headers: HeadersInit = {}): HeadersInit {
  const token = getCsrfToken()
  const headersObj = headers instanceof Headers ? Object.fromEntries(headers.entries()) : headers

  if (token) {
    return {
      ...headersObj,
      "X-CSRF-Token": token,
    }
  }

  return headersObj
}

/**
 * Fetch wrapper with CSRF token
 */
export async function fetchWithCsrf(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const headers = addCsrfTokenToHeaders(options.headers)

  return fetch(url, {
    ...options,
    headers,
  })
}

