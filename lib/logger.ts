/**
 * Production-safe logging utility
 * Only logs in development and test environments
 * In production, only critical errors are logged
 */

// Safe access to process.env for both server and client
const getEnv = () => {
  if (typeof window === 'undefined') {
    // Server-side
    return process.env.NODE_ENV || 'development'
  }
  // Client-side - use Next.js public env or default
  return process.env.NEXT_PUBLIC_NODE_ENV || 'development'
}

const nodeEnv = getEnv()
const isDevelopment = nodeEnv === 'development'
const isTest = nodeEnv === 'test'
const isProduction = nodeEnv === 'production'

type LogLevel = 'debug' | 'info' | 'warn' | 'error'

interface LogEntry {
  level: LogLevel
  message: string
  data?: unknown
  timestamp: string
}

function formatLogEntry(level: LogLevel, message: string, data?: unknown): LogEntry {
  return {
    level,
    message,
    data,
    timestamp: new Date().toISOString(),
  }
}

/**
 * Logger utility for application-wide logging
 */
export const logger = {
  /**
   * Debug logs - only in development/test
   */
  debug: (message: string, ...args: unknown[]) => {
    if (isDevelopment || isTest) {
      const entry = formatLogEntry('debug', message, args.length > 0 ? args : undefined)
      console.debug('[DEBUG]', entry.message, entry.data || '')
    }
  },

  /**
   * Info logs - only in development/test
   */
  info: (message: string, ...args: unknown[]) => {
    if (isDevelopment || isTest) {
      const entry = formatLogEntry('info', message, args.length > 0 ? args : undefined)
      console.info('[INFO]', entry.message, entry.data || '')
    }
  },

  /**
   * Warning logs - shown in all environments
   */
  warn: (message: string, ...args: unknown[]) => {
    const entry = formatLogEntry('warn', message, args.length > 0 ? args : undefined)
    console.warn('[WARN]', entry.message, entry.data || '')
  },

  /**
   * Error logs - always shown, even in production
   * Use for critical errors that need monitoring
   */
  error: (message: string, error?: Error | unknown, ...args: unknown[]) => {
    const entry = formatLogEntry('error', message, {
      error: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: isDevelopment ? error.stack : undefined,
      } : error,
      ...(args.length > 0 && { additionalData: args }),
    })
    
    console.error('[ERROR]', entry.message, entry.data || '')
    
    // Send to Sentry if configured
    if (typeof window === 'undefined' && typeof require !== 'undefined') {
      // Server-side: use dynamic import to avoid bundling Sentry in client
      import('@sentry/nextjs').then((Sentry) => {
        if (error instanceof Error) {
          Sentry.captureException(error, {
            extra: { message, additionalData: args },
          })
        } else {
          Sentry.captureMessage(message, {
            level: 'error',
            extra: { error, additionalData: args },
          })
        }
      }).catch(() => {
        // Sentry not available, ignore
      })
    } else if (typeof window !== 'undefined') {
      // Client-side: use global Sentry
      if (typeof (window as any).Sentry !== 'undefined') {
        const Sentry = (window as any).Sentry
        if (error instanceof Error) {
          Sentry.captureException(error, {
            extra: { message, additionalData: args },
          })
        } else {
          Sentry.captureMessage(message, {
            level: 'error',
            extra: { error, additionalData: args },
          })
        }
      }
    }
  },
}

/**
 * Server-side logger (for API routes and server components)
 */
export const serverLogger = {
  ...logger,
  
  /**
   * Log API request (development only)
   */
  request: (method: string, path: string, status?: number) => {
    if (isDevelopment) {
      logger.info(`[${method}] ${path}${status ? ` - ${status}` : ''}`)
    }
  },

  /**
   * Log API error with context
   */
  apiError: (path: string, error: Error | unknown, statusCode?: number) => {
    logger.error(`API Error [${path}]`, error, { statusCode })
  },
}

