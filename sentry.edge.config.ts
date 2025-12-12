/**
 * Sentry Edge runtime configuration
 * This file configures Sentry for Edge runtime (middleware)
 */

import * as Sentry from "@sentry/nextjs"

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  
  // Adjust this value in production
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0,
  
  // Disabled by default to reduce console noise
  debug: false,
})

