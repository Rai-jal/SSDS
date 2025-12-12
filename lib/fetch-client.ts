/**
 * Client-side fetch utilities
 * Ensures all API requests include authentication cookies and CSRF tokens
 */

"use client";

import { getCsrfToken } from "./csrf-client";

/**
 * Fetch wrapper that automatically includes:
 * - credentials (cookies) for authentication
 * - CSRF token for POST/PUT/DELETE requests
 */
export async function authenticatedFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(options.headers);

  // Add CSRF token for state-changing requests
  const method = (options.method || "GET").toUpperCase();
  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrfToken = getCsrfToken();
    if (csrfToken) {
      headers.set("X-CSRF-Token", csrfToken);
    } else {
      // If no CSRF token found, try to get it by making a GET request first
      // This will trigger the middleware to set the cookie
      console.warn("CSRF token not found, attempting to refresh...");
      try {
        await fetch("/api/auth/user", {
          method: "GET",
          credentials: "include",
        });
        // Try again after refresh
        const refreshedToken = getCsrfToken();
        if (refreshedToken) {
          headers.set("X-CSRF-Token", refreshedToken);
        }
      } catch (e) {
        console.error("Failed to refresh CSRF token:", e);
      }
    }
  }

  // Always include credentials (cookies) for authentication
  return fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });
}
