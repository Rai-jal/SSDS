"use client"

import type React from "react"
import { createContext, useContext, useEffect, useState } from "react"
import type { User } from "@supabase/supabase-js"
import { createSupabaseBrowserClient } from "@/lib/supabase"
import { logger } from "@/lib/logger"

interface AuthContextType {
  user: User | null
  loading: boolean
  signingOut: boolean
  signIn: (email: string, password: string) => Promise<{ error: any }>
  signUp: (email: string, password: string, userData: any) => Promise<{ error: any }>
  signOut: () => Promise<void>
  getUserRole: () => string | null
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [signingOut, setSigningOut] = useState(false)

  // Create the browser client once
  const supabase = createSupabaseBrowserClient()

  useEffect(() => {
    try {
      // Get initial session
      supabase.auth.getSession().then(({ data: { session } }) => {
        logger.debug("AuthContext: Initial session loaded", session?.user?.email)
        setUser(session?.user ?? null)
        setLoading(false)
      }).catch((error) => {
        logger.error("AuthContext: Error getting session", error)
        setLoading(false)
      })

      // Listen for auth changes
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(async (event, session) => {
        logger.debug("AuthContext: Auth state changed", event, session?.user?.email)
        setUser(session?.user ?? null)
        setLoading(false)

        if (event === "SIGNED_OUT") {
          setSigningOut(false)
        }
      })

      return () => subscription.unsubscribe()
    } catch (error) {
      logger.error("AuthContext: Error in useEffect", error)
      setLoading(false)
    }
  }, [])

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (data.session) {
      setUser(data.session.user)
    }

    return { error }
  }

  const signUp = async (email: string, password: string, userData: any) => {
    logger.debug("AuthContext: Starting signup", { email, userData })
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: userData,
      },
    })
    if (error) {
      logger.error("AuthContext: Signup failed", error)
    } else {
      logger.debug("AuthContext: Signup successful", { email })
    }
    return { error }
  }

  const signOut = async () => {
    try {
      setSigningOut(true)
      await supabase.auth.signOut()

      // Add a small delay to show the loading state
      await new Promise((resolve) => setTimeout(resolve, 500))

      // Redirect to login page after signout
      window.location.href = "/auth/login"
    } catch (error) {
      logger.error("Error signing out", error)
      setSigningOut(false)
    }
  }

  const getUserRole = () => {
    if (!user) return null

    // Get role from user metadata (real registration data)
    if (user.user_metadata?.role) {
      return user.user_metadata.role
    }

    return "student" // default fallback
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signingOut,
        signIn,
        signUp,
        signOut,
        getUserRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
