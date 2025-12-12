"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

export default function HomePage() {
  const router = useRouter()

  useEffect(() => {
    // Redirect directly to sign in page
    router.replace("/auth/login")
  }, [router])

  // Show nothing while redirecting
  return null
}
