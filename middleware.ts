import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import type { CookieOptions } from '@supabase/ssr/dist/main/types'
import { rateLimit, createRateLimitHeaders } from '@/lib/rate-limit'
import { requiresCsrfProtection, validateCsrfToken, generateCsrfToken, createCsrfErrorResponse } from '@/lib/csrf'

interface CookieToSet {
  name: string
  value: string
  options?: {
    maxAge?: number
    expires?: Date
    path?: string
    domain?: string
    secure?: boolean
    httpOnly?: boolean
    sameSite?: 'strict' | 'lax' | 'none'
  }
}

export async function middleware(req: NextRequest) {
  const res = NextResponse.next()
  const isProduction = process.env.NODE_ENV === 'production'

  // Rate limiting for API routes
  if (req.nextUrl.pathname.startsWith('/api/')) {
    // Determine rate limit type based on endpoint
    let rateLimitType: 'auth' | 'api' | 'read' | 'write' | 'upload' = 'api'
    
    if (req.nextUrl.pathname.includes('/auth/')) {
      rateLimitType = 'auth'
    } else if (req.nextUrl.pathname.includes('/upload') || req.nextUrl.pathname.includes('/documents')) {
      rateLimitType = 'upload'
    } else if (req.method === 'GET') {
      rateLimitType = 'read'
    } else if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
      rateLimitType = 'write'
    }

    const rateLimitResult = await rateLimit(req, rateLimitType)
    
    if (rateLimitResult && !rateLimitResult.success) {
      return NextResponse.json(
        {
          error: 'Too many requests',
          message: 'Rate limit exceeded. Please try again later.',
          retryAfter: Math.ceil((rateLimitResult.reset - Date.now()) / 1000),
        },
        {
          status: 429,
          headers: {
            ...createRateLimitHeaders(rateLimitResult),
            'Retry-After': Math.ceil((rateLimitResult.reset - Date.now()) / 1000).toString(),
          },
        }
      )
    }

    // Add rate limit headers to successful requests
    if (rateLimitResult) {
      Object.entries(createRateLimitHeaders(rateLimitResult)).forEach(([key, value]) => {
        res.headers.set(key, value)
      })
    }
  }

  // Supabase session management
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => req.cookies.getAll(),
          setAll: (cookies: { name: string; value: string; options: CookieOptions }[]) => {
            cookies.forEach(({ name, value, options }) => {
              let fixedOptions = { ...options };
              if (typeof fixedOptions.sameSite === 'boolean') {
                fixedOptions.sameSite = fixedOptions.sameSite ? 'strict' : undefined;
              }
              res.cookies.set(name, value, fixedOptions)
            })
          }
        }
      }
    )

    // This will refresh the session if needed
    await supabase.auth.getSession()
  }

  // Apply security headers (production only)
  if (isProduction) {
    // Strict Transport Security (HSTS) - 2 years with includeSubDomains
    res.headers.set(
      'Strict-Transport-Security',
      'max-age=63072000; includeSubDomains; preload'
    )

    // Prevent MIME type sniffing
    res.headers.set('X-Content-Type-Options', 'nosniff')

    // Prevent clickjacking
    res.headers.set('X-Frame-Options', 'DENY')

    // Control referrer information
    res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')

    // Content Security Policy (tightened for production)
    // If you add inline scripts, move to nonces/hashes instead of relaxing CSP.
    const csp = [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'", // keep inline styles for Tailwind; remove if you add nonces
      "img-src 'self' data: https:",
      "font-src 'self' data:",
      "connect-src 'self' https://*.supabase.co https://*.supabase.in",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; ')

    res.headers.set('Content-Security-Policy', csp)

    // Permissions Policy (formerly Feature Policy)
    res.headers.set(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), interest-cohort=()'
    )

    // XSS Protection (legacy, but still useful)
    res.headers.set('X-XSS-Protection', '1; mode=block')
  }

  // CSRF protection for API routes
  if (req.nextUrl.pathname.startsWith('/api/') && requiresCsrfProtection(req)) {
    const isValid = await validateCsrfToken(req)
    if (!isValid) {
      return createCsrfErrorResponse()
    }
  }

  // Set CSRF token cookie for client-side access
  // Only set if not already present
  if (!req.cookies.get('csrf-token')) {
    const csrfToken = await generateCsrfToken()
    res.cookies.set('csrf-token', csrfToken, {
      httpOnly: false, // Needs to be accessible to JavaScript
      secure: isProduction,
      sameSite: 'strict',
      path: '/',
      maxAge: 60 * 60 * 24, // 24 hours
    })
  }

  // HTTPS enforcement in production
  if (isProduction && req.nextUrl.protocol === 'http:') {
    const httpsUrl = req.nextUrl.clone()
    httpsUrl.protocol = 'https:'
    return NextResponse.redirect(httpsUrl, 301)
  }

  return res
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
}
