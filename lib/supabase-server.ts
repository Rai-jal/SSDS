import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { SupabaseClient } from "@supabase/supabase-js"
import { serverLogger } from './logger'

/**
 * Returns a fully-featured Supabase client **when env-vars are present**.
 * In v0/preview – where NEXT_PUBLIC_SUPABASE_URL / ANON_KEY are undefined –
 * we gracefully fall back to a **stub client** so that pages render instead
 * of crashing with "supabaseUrl is required".
 */
export async function createServerSupabaseClient(): Promise<SupabaseClient> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  /* ---------- 1)  REAL Supabase client (env-vars exist) ----------- */
  if (supabaseUrl && supabaseAnonKey) {
    const cookieStore = await cookies()
    
    // Debug: Log available cookies (development only)
    serverLogger.debug("Server: Available cookies", cookieStore.getAll().map(c => c.name))
    
    return createServerClient(supabaseUrl, supabaseAnonKey, { cookies: cookies() })
  }

  /* ---------- 2)  MOCK client (preview / env-vars missing) -------- */
  serverLogger.warn("Supabase env vars missing – falling back to mock server client (preview only).")

  /* Lightweight in-memory stub that fulfils only the auth helpers used
     in our Server Components / middleware. */
  const listeners: Array<(event: string, session: any) => void> = []
  let isSignedIn = false

  function notify(event: string) {
    const session = isSignedIn ? { user: { id: "demo-user" } } : null
    listeners.forEach((cb) => cb(event, session))
  }

  const mockAuth = {
    async getUser() {
      return { data: { user: isSignedIn ? { id: "demo-user" } : null } }
    },
    async getSession() {
      return { data: { session: isSignedIn ? { user: { id: "demo-user" } } : null } }
    },
    onAuthStateChange(callback: (event: string, session: any) => void) {
      listeners.push(callback)
      return { data: { subscription: { unsubscribe: () => {} } } }
    },
    async signOut() {
      isSignedIn = false
      notify("SIGNED_OUT")
    },
  }

  // @ts-ignore – only a subset of SupabaseClient implemented
  return { auth: mockAuth } as SupabaseClient
}
