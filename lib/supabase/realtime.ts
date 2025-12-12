/**
 * Real-time subscription utilities for Supabase
 * 
 * IMPORTANT: These subscriptions rely on Row-Level Security (RLS) policies
 * to ensure users can only subscribe to data they're authorized to access.
 * 
 * RLS Policies Required:
 * - notifications: Users can only see notifications where user_id matches their auth.uid()
 * - messages: Users can only see messages where sender_id or recipient_id matches their auth.uid()
 * - documents: Users can only see documents for projects they're associated with
 * 
 * Verify RLS policies in Supabase Dashboard:
 * - Authentication > Policies > Row Level Security
 */

import { createSupabaseBrowserClient } from "@/lib/supabase"
import type { RealtimeChannel } from "@supabase/supabase-js"
import { logger } from "@/lib/logger"

/**
 * Subscribe to real-time notifications for a specific user
 * 
 * @param userId - The authenticated user's ID
 * @param callback - Function to call when a new notification is received
 * @returns Subscription channel for cleanup
 */
export function subscribeToNotifications(
  userId: string,
  callback: (payload: {
    eventType: "INSERT" | "UPDATE" | "DELETE"
    new?: any
    old?: any
  }) => void
): RealtimeChannel {
  const supabase = createSupabaseBrowserClient()

  const channel = supabase
    .channel(`notifications:${userId}`)
    .on(
      "postgres_changes",
      {
        event: "*", // Listen to INSERT, UPDATE, DELETE
        schema: "public",
        table: "notifications",
        filter: `user_id=eq.${userId}`, // RLS-safe filter
      },
      (payload) => {
        logger.debug("Notification received", {
          eventType: payload.eventType,
          notificationId: payload.new?.id || payload.old?.id,
        })

        callback({
          eventType: payload.eventType as "INSERT" | "UPDATE" | "DELETE",
          new: payload.new,
          old: payload.old,
        })
      }
    )
    .subscribe((status) => {
      if (status === "SUBSCRIBED") {
        logger.debug("Subscribed to notifications", { userId })
      } else if (status === "CHANNEL_ERROR") {
        logger.error("Failed to subscribe to notifications", new Error("Channel error"), { userId })
      }
    })

  return channel
}

/**
 * Subscribe to real-time updates for a specific project
 * Includes messages and documents
 * 
 * @param projectId - The project ID to subscribe to
 * @param callbacks - Object with callbacks for different event types
 * @returns Subscription channel for cleanup
 */
export function subscribeToProjectChanges(
  projectId: string,
  callbacks: {
    onMessage?: (payload: { eventType: "INSERT" | "UPDATE" | "DELETE"; new?: any; old?: any }) => void
    onDocument?: (payload: { eventType: "INSERT" | "UPDATE" | "DELETE"; new?: any; old?: any }) => void
    onFeedback?: (payload: { eventType: "INSERT" | "UPDATE" | "DELETE"; new?: any; old?: any }) => void
  }
): RealtimeChannel {
  const supabase = createSupabaseBrowserClient()

  const channel = supabase.channel(`project:${projectId}`)

  // Subscribe to messages
  if (callbacks.onMessage) {
    channel.on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "messages",
        filter: `project_id=eq.${projectId}`, // RLS-safe filter
      },
      (payload) => {
        logger.debug("Project message received", {
          eventType: payload.eventType,
          projectId,
          messageId: payload.new?.id || payload.old?.id,
        })

        callbacks.onMessage!({
          eventType: payload.eventType as "INSERT" | "UPDATE" | "DELETE",
          new: payload.new,
          old: payload.old,
        })
      }
    )
  }

  // Subscribe to documents
  if (callbacks.onDocument) {
    channel.on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "documents",
        filter: `project_id=eq.${projectId}`, // RLS-safe filter
      },
      (payload) => {
        logger.debug("Project document received", {
          eventType: payload.eventType,
          projectId,
          documentId: payload.new?.id || payload.old?.id,
        })

        callbacks.onDocument!({
          eventType: payload.eventType as "INSERT" | "UPDATE" | "DELETE",
          new: payload.new,
          old: payload.old,
        })
      }
    )
  }

  // Subscribe to feedback (document feedback)
  if (callbacks.onFeedback) {
    channel.on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "feedback",
        filter: `project_id=eq.${projectId}`, // RLS-safe filter
      },
      (payload) => {
        logger.debug("Project feedback received", {
          eventType: payload.eventType,
          projectId,
          feedbackId: payload.new?.id || payload.old?.id,
        })

        callbacks.onFeedback!({
          eventType: payload.eventType as "INSERT" | "UPDATE" | "DELETE",
          new: payload.new,
          old: payload.old,
        })
      }
    )
  }

  channel.subscribe((status) => {
    if (status === "SUBSCRIBED") {
      logger.debug("Subscribed to project changes", { projectId })
    } else if (status === "CHANNEL_ERROR") {
      logger.error("Failed to subscribe to project changes", new Error("Channel error"), { projectId })
    }
  })

  return channel
}

/**
 * Unsubscribe from a real-time channel
 * 
 * @param channel - The channel to unsubscribe from
 */
export function unsubscribeFromChannel(channel: RealtimeChannel): void {
  const supabase = createSupabaseBrowserClient()
  supabase.removeChannel(channel)
  logger.debug("Unsubscribed from channel", { channel: channel.topic })
}

