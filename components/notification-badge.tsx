"use client"

import { useEffect, useState } from "react"
import { Bell } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useNotifications } from "@/hooks/use-notifications"
import { cn } from "@/lib/utils"

interface NotificationBadgeProps {
  className?: string
  showCount?: boolean
  flashOnNew?: boolean
}

/**
 * Notification badge component with real-time updates
 * Displays unread notification count and flashes when new notifications arrive
 */
export function NotificationBadge({ className, showCount = true, flashOnNew = true }: NotificationBadgeProps) {
  const { unreadCount, notifications } = useNotifications()
  const [isFlashing, setIsFlashing] = useState(false)
  const [previousCount, setPreviousCount] = useState(unreadCount)

  // Flash animation when new notification arrives
  useEffect(() => {
    if (flashOnNew && unreadCount > previousCount && previousCount > 0) {
      setIsFlashing(true)
      const timer = setTimeout(() => setIsFlashing(false), 2000)
      return () => clearTimeout(timer)
    }
    setPreviousCount(unreadCount)
  }, [unreadCount, previousCount, flashOnNew])

  if (!showCount && unreadCount === 0) {
    return null
  }

  return (
    <div className={cn("relative inline-flex items-center", className)}>
      <Bell className={cn("h-5 w-5 transition-all duration-300", isFlashing && "animate-pulse text-green-600")} />
      {showCount && unreadCount > 0 && (
        <Badge
          variant="destructive"
          className={cn(
            "absolute -top-2 -right-2 h-5 min-w-5 flex items-center justify-center px-1.5 text-xs font-bold rounded-full",
            isFlashing && "animate-pulse scale-110"
          )}
        >
          {unreadCount > 99 ? "99+" : unreadCount}
        </Badge>
      )}
    </div>
  )
}

