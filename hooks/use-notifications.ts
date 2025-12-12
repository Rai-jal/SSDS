"use client"

import { useState, useEffect, useRef } from "react"
import { useAuth } from "@/contexts/auth-context"
import { subscribeToNotifications, unsubscribeFromChannel } from "@/lib/supabase/realtime"
import type { RealtimeChannel } from "@supabase/supabase-js"
import { logger } from "@/lib/logger"

interface Notification {
  id: string
  title: string
  content: string
  notification_type: string
  is_read: boolean
  created_at: string
  user_id?: string
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { user } = useAuth()
  const channelRef = useRef<RealtimeChannel | null>(null)

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }

    const fetchNotifications = async () => {
      try {
        const response = await fetch("/api/notifications")
        if (!response.ok) throw new Error("Failed to fetch notifications")

        const data = await response.json()
        setNotifications(data || [])
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Unknown error"
        setError(errorMessage)
        logger.error("Failed to fetch notifications", err)
      } finally {
        setLoading(false)
      }
    }

    // Fetch initial notifications
    fetchNotifications()

    // Set up real-time subscription
    try {
      const channel = subscribeToNotifications(user.id, (payload) => {
        if (payload.eventType === "INSERT" && payload.new) {
          // Prepend new notification to the list
          setNotifications((prev) => {
            // Check if notification already exists (prevent duplicates)
            const exists = prev.some((n) => n.id === payload.new.id)
            if (exists) return prev
            return [payload.new as Notification, ...prev]
          })
        } else if (payload.eventType === "UPDATE" && payload.new) {
          // Update existing notification
          setNotifications((prev) =>
            prev.map((notif) => (notif.id === payload.new.id ? { ...notif, ...payload.new } : notif))
          )
        } else if (payload.eventType === "DELETE" && payload.old) {
          // Remove deleted notification
          setNotifications((prev) => prev.filter((notif) => notif.id !== payload.old.id))
        }
      })

      channelRef.current = channel
    } catch (err) {
      logger.error("Failed to set up notification subscription", err)
      setError("Failed to set up real-time updates")
    }

    // Cleanup subscription on unmount
    return () => {
      if (channelRef.current) {
        unsubscribeFromChannel(channelRef.current)
        channelRef.current = null
      }
    }
  }, [user])

  const markAsRead = async (id: string) => {
    try {
      const response = await fetch(`/api/notifications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_read: true }),
      })

      if (response.ok) {
        setNotifications((prev) => prev.map((notif) => (notif.id === id ? { ...notif, is_read: true } : notif)))
      }
    } catch (err) {
      console.error("Error marking notification as read:", err)
    }
  }

  const createNotification = async (notificationData: {
    user_id: string
    title: string
    content: string
    notification_type?: string
  }) => {
    try {
      const response = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(notificationData),
      })

      if (!response.ok) throw new Error("Failed to create notification")

      return await response.json()
    } catch (err) {
      console.error("Error creating notification:", err)
      throw err
    }
  }

  return {
    notifications,
    loading,
    error,
    markAsRead,
    createNotification,
    unreadCount: notifications.filter((n) => !n.is_read).length,
  }
}
