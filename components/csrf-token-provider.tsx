/**
 * CSRF Token Provider
 * Provides CSRF token to child components via context
 */

"use client"

import { createContext, useContext, useEffect, useState, ReactNode } from "react"
import { getCsrfToken } from "@/lib/csrf-client"

interface CsrfContextType {
  token: string | null
  refreshToken: () => void
}

const CsrfContext = createContext<CsrfContextType>({
  token: null,
  refreshToken: () => {},
})

export function useCsrfToken() {
  return useContext(CsrfContext)
}

interface CsrfTokenProviderProps {
  children: ReactNode
}

export function CsrfTokenProvider({ children }: CsrfTokenProviderProps) {
  const [token, setToken] = useState<string | null>(null)

  const refreshToken = () => {
    const newToken = getCsrfToken()
    setToken(newToken)
  }

  useEffect(() => {
    // Get token on mount
    refreshToken()

    // Refresh token every 30 minutes
    const interval = setInterval(refreshToken, 30 * 60 * 1000)

    return () => clearInterval(interval)
  }, [])

  return <CsrfContext.Provider value={{ token, refreshToken }}>{children}</CsrfContext.Provider>
}

