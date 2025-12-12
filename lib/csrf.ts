/**
 * CSRF protection utilities
 * Generates and validates CSRF tokens for forms and API calls
 * Uses Web Crypto API for Edge runtime compatibility
 */

import { NextRequest } from "next/server"

// CSRF secret from environment variable
// IMPORTANT: In production, set CSRF_SECRET to a secure random string (at least 32 characters)
// You can generate one using: openssl rand -hex 32
const CSRF_SECRET = process.env.CSRF_SECRET

if (!CSRF_SECRET) {
  // Fail fast so we never generate predictable tokens
  throw new Error(
    "CSRF_SECRET is required. Generate one with `openssl rand -hex 32` and set it in your environment."
  )
}
const CSRF_TOKEN_HEADER = "X-CSRF-Token"
const CSRF_COOKIE_NAME = "csrf-token"

// Cache the HMAC key to avoid re-importing on every request
let cachedKey: CryptoKey | null = null

function getCrypto(): Crypto {
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.subtle) {
    return globalThis.crypto as Crypto
  }
  // Node fallback
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { webcrypto } = require("crypto")
  return webcrypto as Crypto
}

/**
 * Get or create the HMAC key for signing tokens
 */
async function getHmacKey(): Promise<CryptoKey> {
  if (cachedKey) {
    return cachedKey
  }

  // Convert secret string to ArrayBuffer
  const encoder = new TextEncoder()
  const keyData = encoder.encode(CSRF_SECRET)

  // Import key for HMAC-SHA256
  const cryptoInstance = getCrypto()

  cachedKey = await cryptoInstance.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  )

  return cachedKey
}

/**
 * Generate random bytes using Web Crypto API
 */
function generateRandomBytes(length: number): Uint8Array {
  const array = new Uint8Array(length)
  crypto.getRandomValues(array)
  return array
}

/**
 * Convert Uint8Array to hex string
 */
function uint8ArrayToHex(array: Uint8Array): string {
  return Array.from(array)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

/**
 * Convert hex string to Uint8Array
 */
function hexToUint8Array(hex: string): Uint8Array {
  const matches = hex.match(/.{1,2}/g)
  if (!matches) {
    throw new Error("Invalid hex string")
  }
  return new Uint8Array(matches.map((byte) => parseInt(byte, 16)))
}

/**
 * Generate a CSRF token (async for Edge runtime)
 */
export async function generateCsrfToken(): Promise<string> {
  // Generate random token (32 bytes = 64 hex characters)
  const tokenBytes = generateRandomBytes(32)
  const token = uint8ArrayToHex(tokenBytes)

  // Sign the token with HMAC
  const key = await getHmacKey()
  const encoder = new TextEncoder()
  const cryptoInstance = getCrypto()
  const signature = await cryptoInstance.subtle.sign(
    "HMAC",
    key,
    encoder.encode(token)
  )
  const signatureHex = uint8ArrayToHex(new Uint8Array(signature))

  return `${token}.${signatureHex}`
}

/**
 * Verify a CSRF token (async for Edge runtime)
 */
export async function verifyCsrfToken(token: string): Promise<boolean> {
  try {
    const [tokenPart, signature] = token.split(".")
    if (!tokenPart || !signature) {
      return false
    }

    // Verify the signature
    const key = await getHmacKey()
    const encoder = new TextEncoder()
    const signatureBytes = hexToUint8Array(signature)
    const cryptoInstance = getCrypto()
    const isValid = await cryptoInstance.subtle.verify(
      "HMAC",
      key,
      signatureBytes,
      encoder.encode(tokenPart)
    )

    return isValid
  } catch {
    return false
  }
}

/**
 * Get CSRF token from request
 */
export function getCsrfTokenFromRequest(request: NextRequest): string | null {
  // Try header first (for API calls)
  const headerToken = request.headers.get(CSRF_TOKEN_HEADER)
  if (headerToken) {
    return headerToken
  }

  // Try form data (for form submissions)
  // Note: This requires parsing form data, which is async
  // For now, we'll rely on headers for API calls and cookies for forms

  // Try cookie (for form submissions)
  const cookieToken = request.cookies.get(CSRF_COOKIE_NAME)?.value
  if (cookieToken) {
    return cookieToken
  }

  return null
}

/**
 * Validate CSRF token from request (async for Edge runtime)
 */
export async function validateCsrfToken(request: NextRequest): Promise<boolean> {
  const token = getCsrfTokenFromRequest(request)
  if (!token) {
    return false
  }

  return verifyCsrfToken(token)
}

/**
 * Check if request needs CSRF protection
 * GET, HEAD, OPTIONS requests typically don't need CSRF protection
 */
export function requiresCsrfProtection(request: NextRequest): boolean {
  const method = request.method.toUpperCase()
  const pathname = request.nextUrl.pathname

  // Skip CSRF for safe methods
  if (["GET", "HEAD", "OPTIONS"].includes(method)) {
    return false
  }

  // Skip CSRF for public endpoints (if any)
  const publicEndpoints = ["/api/health", "/api/public"]
  if (publicEndpoints.some((endpoint) => pathname.startsWith(endpoint))) {
    return false
  }

  // All other requests need CSRF protection
  return true
}

/**
 * Create CSRF error response
 */
export function createCsrfErrorResponse(): Response {
  return new Response(
    JSON.stringify({
      error: "CSRF token validation failed",
      message: "Invalid or missing CSRF token. Please refresh the page and try again.",
    }),
    {
      status: 403,
      headers: {
        "Content-Type": "application/json",
      },
    }
  )
}

