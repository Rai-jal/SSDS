"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/components/ui/use-toast"
import { GraduationCap, Loader2, Eye, EyeOff, Lock } from "lucide-react"
import { updatePasswordSchema, type UpdatePasswordFormData } from "@/lib/validations"
import { createSupabaseBrowserClient } from "@/lib/supabase"
import { useAuth } from "@/contexts/auth-context"
import { logger } from "@/lib/logger"

export function UpdatePasswordForm() {
  const router = useRouter()
  const { toast } = useToast()
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<UpdatePasswordFormData>({
    resolver: zodResolver(updatePasswordSchema),
  })

  // Handle password reset token from email link
  useEffect(() => {
    let timeoutId: NodeJS.Timeout | null = null
    let subscription: { unsubscribe: () => void } | null = null
    let hasResolved = false

    const handlePasswordReset = async () => {
      const supabase = createSupabaseBrowserClient()

      // Check for hash fragments in URL (Supabase password reset tokens)
      // These are in the format: #access_token=...&type=recovery&...
      const hashParams = new URLSearchParams(window.location.hash.substring(1))
      const accessToken = hashParams.get("access_token")
      const type = hashParams.get("type")

      logger.debug("Checking for password reset token", { 
        hasToken: !!accessToken, 
        type,
        hash: window.location.hash.substring(0, 50) // Log first 50 chars for debugging
      })

      // Set up auth state change listener FIRST
      // This is crucial - Supabase processes hash fragments and fires events
      subscription = supabase.auth.onAuthStateChange(async (event, session) => {
        if (hasResolved) return // Prevent multiple resolutions

        logger.debug("Auth state changed", { event, hasSession: !!session })

        if (event === "PASSWORD_RECOVERY" && session) {
          // This is the key event - Supabase has processed the recovery token
          logger.debug("PASSWORD_RECOVERY event detected, session established")
          hasResolved = true
          setCheckingSession(false)
          // Clear hash from URL for security
          window.history.replaceState(null, "", window.location.pathname)
        } else if (event === "SIGNED_IN" && session) {
          // User signed in (could be from recovery or existing session)
          logger.debug("SIGNED_IN event detected")
          hasResolved = true
          setCheckingSession(false)
        } else if (event === "SIGNED_OUT" || (event === "TOKEN_REFRESHED" && !session)) {
          // Session expired or invalid
          if (!hasResolved) {
            logger.debug("Session invalid or expired", { event })
            hasResolved = true
            toast({
              title: "Session expired",
              description: "Your password reset session has expired. Please request a new link.",
              variant: "destructive",
            })
            timeoutId = setTimeout(() => {
              router.push("/auth/forgot-password")
            }, 2000)
          }
        }
      }).data.subscription

      // If we have a recovery token, Supabase will process it automatically
      // We just need to wait for the PASSWORD_RECOVERY event
      if (type === "recovery" && accessToken) {
        logger.debug("Recovery token found, waiting for Supabase to process...")
        
        // Set a fallback timeout in case the event doesn't fire
        timeoutId = setTimeout(async () => {
          if (hasResolved) return

          const {
            data: { session },
            error: sessionError,
          } = await supabase.auth.getSession()

          if (sessionError) {
            logger.error("Error getting session", sessionError)
          }

          if (session) {
            logger.debug("Session found after timeout")
            hasResolved = true
            setCheckingSession(false)
            window.history.replaceState(null, "", window.location.pathname)
          } else {
            // Still no session after waiting
            logger.warn("No session found after processing recovery token")
            hasResolved = true
            toast({
              title: "Invalid or expired link",
              description: "This password reset link is invalid or has expired. Please request a new one.",
              variant: "destructive",
            })
            setTimeout(() => {
              router.push("/auth/forgot-password")
            }, 2000)
          }
        }, 3000) // Give Supabase 3 seconds to process
      } else {
        // No recovery token - check for existing session
        const {
          data: { session: existingSession },
        } = await supabase.auth.getSession()

        if (existingSession) {
          logger.debug("Existing session found")
          hasResolved = true
          setCheckingSession(false)
        } else if (user) {
          // Check auth context as fallback
          logger.debug("User found in auth context")
          hasResolved = true
          setCheckingSession(false)
        } else {
          // No token, no session, no user - invalid state
          logger.warn("No recovery token and no authenticated user")
          hasResolved = true
          toast({
            title: "Invalid or expired link",
            description: "This password reset link is invalid or has expired. Please request a new one.",
            variant: "destructive",
          })
          timeoutId = setTimeout(() => {
            router.push("/auth/forgot-password")
          }, 2000)
        }
      }
    }

    handlePasswordReset()

    return () => {
      if (timeoutId) clearTimeout(timeoutId)
      if (subscription) subscription.unsubscribe()
    }
  }, [router, toast, user])

  const onSubmit = async (data: UpdatePasswordFormData) => {
    try {
      setLoading(true)

      const supabase = createSupabaseBrowserClient()

      // Verify we have a session before updating password
      const {
        data: { session: currentSession },
      } = await supabase.auth.getSession()

      if (!currentSession) {
        toast({
          title: "Session expired",
          description: "Your password reset session has expired. Please request a new link.",
          variant: "destructive",
        })
        router.push("/auth/forgot-password")
        return
      }

      // Update the password
      const { error, data: updateData } = await supabase.auth.updateUser({
        password: data.password,
      })

      if (error) {
        logger.error("Password update error", error)
        
        // Provide more specific error messages
        if (error.message.includes("weak") || error.message.includes("password")) {
          toast({
            title: "Password too weak",
            description: "Please choose a stronger password with at least 8 characters.",
            variant: "destructive",
          })
        } else if (error.message.includes("expired") || error.message.includes("invalid")) {
          toast({
            title: "Link expired",
            description: "This password reset link has expired. Please request a new one.",
            variant: "destructive",
          })
          setTimeout(() => {
            router.push("/auth/forgot-password")
          }, 2000)
        } else {
          toast({
            title: "Reset failed",
            description: error.message || "Failed to update password. Please try again.",
            variant: "destructive",
          })
        }
        return
      }

      // Success - password updated
      logger.debug("Password updated successfully", { userId: updateData.user?.id })

      toast({
        title: "Password updated",
        description: "Your password has been successfully updated. Redirecting to login...",
      })

      // Sign out and redirect to login (user needs to sign in with new password)
      await supabase.auth.signOut()

      // Redirect to login after a short delay
      setTimeout(() => {
        router.push("/auth/login")
      }, 2000)
    } catch (error) {
      logger.error("Unexpected error updating password", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Show loading state while checking session
  if (checkingSession) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center justify-center space-y-4 py-8">
              <Loader2 className="h-8 w-8 animate-spin text-green-600" />
              <p className="text-gray-600">Verifying reset link...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <GraduationCap className="h-8 w-8 text-green-600" />
            <span className="text-2xl font-bold">A+ Creation</span>
          </div>
          <CardTitle>Update Password</CardTitle>
          <CardDescription>
            Enter your new password below
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* NEW PASSWORD */}
            <div className="space-y-2">
              <Label htmlFor="password">New Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  className="pl-10 pr-10"
                  {...register("password")}
                  disabled={loading}
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
              {errors.password && (
                <p className="text-sm text-red-500">{errors.password.message}</p>
              )}
            </div>

            {/* CONFIRM PASSWORD */}
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="••••••••"
                  className="pl-10 pr-10"
                  {...register("confirmPassword")}
                  disabled={loading}
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  disabled={loading}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
              {errors.confirmPassword && (
                <p className="text-sm text-red-500">{errors.confirmPassword.message}</p>
              )}
            </div>

            {/* SUBMIT */}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Updating...
                </>
              ) : (
                "Update Password"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

