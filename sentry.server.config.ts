/**
 * Sentry server-side configuration
 * This file configures Sentry for server-side code (API routes, server components)
 */

import * as Sentry from "@sentry/nextjs"

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  
  // Adjust this value in production, or use tracesSampler for greater control
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0,
  
  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  // Disabled by default to reduce console noise - set to true only when debugging Sentry issues
  debug: false,
  
  // Filter out sensitive data
  beforeSend(event, hint) {
    // Don't send events in development unless explicitly enabled
    if (process.env.NODE_ENV === "development" && !process.env.NEXT_PUBLIC_SENTRY_ENABLE_DEV) {
      return null
    }
    
    // Filter out sensitive information
    if (event.request) {
      // Remove sensitive headers
      if (event.request.headers) {
        delete event.request.headers["authorization"]
        delete event.request.headers["cookie"]
        delete event.request.headers["x-api-key"]
      }
    }
    
    // Don't send database connection errors in production (too noisy)
    if (event.exception) {
      const errorMessage = event.exception.values?.[0]?.value || ""
      if (errorMessage.includes("connection") && errorMessage.includes("database")) {
        return null
      }
    }
    
    return event
  },
})

