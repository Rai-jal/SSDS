import { z } from "zod"

/**
 * Environment variable schema for type-safe configuration
 * All required variables are validated on application startup
 */
const envSchema = z.object({
  // Supabase Configuration (Required)
  NEXT_PUBLIC_SUPABASE_URL: z.string().url("NEXT_PUBLIC_SUPABASE_URL must be a valid URL"),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, "NEXT_PUBLIC_SUPABASE_ANON_KEY is required"),
  
  // Supabase Service Role Key (Required for server-side operations)
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, "SUPABASE_SERVICE_ROLE_KEY is required"),
  
  // Node Environment (Optional, defaults to development)
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  
  // Optional: Application URL
  NEXT_PUBLIC_APP_URL: z.string().url().optional(),
  
  // Optional: Database URL (if using direct connections)
  DATABASE_URL: z.string().url().optional(),
})

/**
 * Validated environment variables
 * This will throw an error on startup if required variables are missing or invalid
 */
function validateEnv() {
  const parsed = envSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    DATABASE_URL: process.env.DATABASE_URL,
  })

  if (!parsed.success) {
    console.error("❌ Invalid environment variables:")
    console.error(JSON.stringify(parsed.error.format(), null, 2))
    throw new Error("Invalid environment variables. Please check your .env file.")
  }

  return parsed.data
}

// Validate and export environment variables
export const env = validateEnv()

/**
 * Type-safe environment configuration
 * Use this instead of directly accessing process.env
 */
export const config = {
  supabase: {
    url: env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
  },
  app: {
    url: env.NEXT_PUBLIC_APP_URL,
    env: env.NODE_ENV,
    isDevelopment: env.NODE_ENV === "development",
    isProduction: env.NODE_ENV === "production",
    isTest: env.NODE_ENV === "test",
  },
  database: {
    url: env.DATABASE_URL,
  },
} as const

/**
 * Helper to get environment variable with type safety
 * @deprecated Use `config` object instead for better type safety
 */
export function getEnv(key: keyof typeof env): string {
  return env[key] as string
}

