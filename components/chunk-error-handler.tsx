"use client"

import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertTriangle, RefreshCw } from "lucide-react"

export function ChunkErrorHandler() {
  useEffect(() => {
    // Listen for chunk loading errors
    const handleChunkError = (event: ErrorEvent) => {
      const errorMessage = event.message || ""
      const isChunkError = 
        errorMessage.includes("Loading chunk") ||
        errorMessage.includes("ChunkLoadError") ||
        errorMessage.includes("Failed to fetch dynamically imported module") ||
        (event.target && (event.target as HTMLElement).tagName === "SCRIPT")

      if (isChunkError) {
        console.error("ChunkLoadError detected:", errorMessage)
        
        // Auto-retry logic: reload after a short delay
        const retryCount = parseInt(sessionStorage.getItem("chunkRetryCount") || "0", 10)
        
        if (retryCount < 3) {
          sessionStorage.setItem("chunkRetryCount", String(retryCount + 1))
          setTimeout(() => {
            window.location.reload()
          }, 1000)
        } else {
          // If retries failed, clear cache and reload
          sessionStorage.removeItem("chunkRetryCount")
          // Clear service worker cache if exists
          if ("serviceWorker" in navigator) {
            navigator.serviceWorker.getRegistrations().then((registrations) => {
              registrations.forEach((registration) => {
                registration.unregister()
              })
            })
          }
          // Force hard reload
          window.location.href = window.location.href
        }
      }
    }

    // Listen for unhandled promise rejections (chunk errors often appear here)
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const errorMessage = event.reason?.message || String(event.reason || "")
      if (
        errorMessage.includes("Loading chunk") ||
        errorMessage.includes("ChunkLoadError") ||
        errorMessage.includes("Failed to fetch dynamically imported module")
      ) {
        console.error("ChunkLoadError in promise rejection:", errorMessage)
        event.preventDefault()
        handleChunkError(new ErrorEvent("error", { message: errorMessage }))
      }
    }

    window.addEventListener("error", handleChunkError)
    window.addEventListener("unhandledrejection", handleUnhandledRejection)

    return () => {
      window.removeEventListener("error", handleChunkError)
      window.removeEventListener("unhandledrejection", handleUnhandledRejection)
    }
  }, [])

  return null
}

export function ChunkErrorFallback({ error, reset }: { error: Error; reset: () => void }) {
  const isChunkError = error.message.includes("Loading chunk") || error.message.includes("ChunkLoadError")

  if (isChunkError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-6 w-6 text-yellow-600" />
              <CardTitle>Loading Error</CardTitle>
            </div>
            <CardDescription>
              A chunk loading error occurred. This usually happens due to a network issue or cache problem.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600">
              Please try refreshing the page. If the problem persists, clear your browser cache.
            </p>
            <div className="flex space-x-2">
              <Button onClick={() => window.location.reload()} className="flex-1">
                <RefreshCw className="mr-2 h-4 w-4" />
                Reload Page
              </Button>
              <Button onClick={reset} variant="outline" className="flex-1">
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // For other errors, show a generic error message
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-6 w-6 text-red-600" />
            <CardTitle>Something went wrong</CardTitle>
          </div>
          <CardDescription>An unexpected error occurred.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600">{error.message}</p>
          <div className="flex space-x-2">
            <Button onClick={() => window.location.reload()} className="flex-1">
              <RefreshCw className="mr-2 h-4 w-4" />
              Reload Page
            </Button>
            <Button onClick={reset} variant="outline" className="flex-1">
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

