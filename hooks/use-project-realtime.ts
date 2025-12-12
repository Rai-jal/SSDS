"use client"

import { useState, useEffect, useRef } from "react"
import { subscribeToProjectChanges, unsubscribeFromChannel } from "@/lib/supabase/realtime"
import type { RealtimeChannel } from "@supabase/supabase-js"
import { logger } from "@/lib/logger"

interface Message {
  id: string
  project_id: string
  sender_id: string
  recipient_id: string
  subject?: string
  content: string
  is_read: boolean
  created_at: string
}

interface Document {
  id: string
  project_id: string
  uploaded_by: string
  title: string
  file_name: string
  file_path: string
  file_size?: number
  mime_type?: string
  version?: string
  is_latest?: boolean
  created_at: string
}

interface Feedback {
  id: string
  project_id: string
  document_id?: string
  supervisor_id: string
  content: string
  feedback_type: string
  is_read: boolean
  created_at: string
}

interface UseProjectRealtimeOptions {
  projectId: string
  onMessageUpdate?: (messages: Message[]) => void
  onDocumentUpdate?: (documents: Document[]) => void
  onFeedbackUpdate?: (feedback: Feedback[]) => void
}

/**
 * Hook for real-time project updates (messages, documents, feedback)
 * 
 * @param options - Configuration object with projectId and update callbacks
 * @returns Object with loading state and error
 */
export function useProjectRealtime(options: UseProjectRealtimeOptions) {
  const { projectId, onMessageUpdate, onDocumentUpdate, onFeedbackUpdate } = options
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const channelRef = useRef<RealtimeChannel | null>(null)
  const messagesRef = useRef<Message[]>([])
  const documentsRef = useRef<Document[]>([])
  const feedbackRef = useRef<Feedback[]>([])

  useEffect(() => {
    if (!projectId) {
      setLoading(false)
      return
    }

    // Fetch initial data
    const fetchInitialData = async () => {
      try {
        // Fetch messages
        if (onMessageUpdate) {
          const messagesResponse = await fetch(`/api/projects/${projectId}/messages`)
          if (messagesResponse.ok) {
            const messages = await messagesResponse.json()
            messagesRef.current = messages || []
            onMessageUpdate(messagesRef.current)
          }
        }

        // Fetch documents
        if (onDocumentUpdate) {
          const documentsResponse = await fetch(`/api/projects/${projectId}/documents`)
          if (documentsResponse.ok) {
            const documents = await documentsResponse.json()
            documentsRef.current = documents || []
            onDocumentUpdate(documentsRef.current)
          }
        }

        // Fetch feedback
        if (onFeedbackUpdate) {
          const feedbackResponse = await fetch(`/api/projects/${projectId}/feedback`)
          if (feedbackResponse.ok) {
            const feedback = await feedbackResponse.json()
            feedbackRef.current = feedback || []
            onFeedbackUpdate(feedbackRef.current)
          }
        }
      } catch (err) {
        logger.error("Failed to fetch initial project data", err)
        setError("Failed to load project data")
      } finally {
        setLoading(false)
      }
    }

    fetchInitialData()

    // Set up real-time subscriptions
    try {
      const channel = subscribeToProjectChanges(projectId, {
        onMessage: (payload) => {
          if (payload.eventType === "INSERT" && payload.new) {
            // Add new message
            messagesRef.current = [payload.new as Message, ...messagesRef.current]
            onMessageUpdate?.(messagesRef.current)
          } else if (payload.eventType === "UPDATE" && payload.new) {
            // Update existing message
            messagesRef.current = messagesRef.current.map((msg) =>
              msg.id === payload.new.id ? { ...msg, ...payload.new } : msg
            )
            onMessageUpdate?.(messagesRef.current)
          } else if (payload.eventType === "DELETE" && payload.old) {
            // Remove deleted message
            messagesRef.current = messagesRef.current.filter((msg) => msg.id !== payload.old.id)
            onMessageUpdate?.(messagesRef.current)
          }
        },
        onDocument: (payload) => {
          if (payload.eventType === "INSERT" && payload.new) {
            // Add new document
            documentsRef.current = [payload.new as Document, ...documentsRef.current]
            onDocumentUpdate?.(documentsRef.current)
          } else if (payload.eventType === "UPDATE" && payload.new) {
            // Update existing document (e.g., feedback added, status changed)
            documentsRef.current = documentsRef.current.map((doc) =>
              doc.id === payload.new.id ? { ...doc, ...payload.new } : doc
            )
            onDocumentUpdate?.(documentsRef.current)
          } else if (payload.eventType === "DELETE" && payload.old) {
            // Remove deleted document
            documentsRef.current = documentsRef.current.filter((doc) => doc.id !== payload.old.id)
            onDocumentUpdate?.(documentsRef.current)
          }
        },
        onFeedback: (payload) => {
          if (payload.eventType === "INSERT" && payload.new) {
            // Add new feedback
            feedbackRef.current = [payload.new as Feedback, ...feedbackRef.current]
            onFeedbackUpdate?.(feedbackRef.current)
          } else if (payload.eventType === "UPDATE" && payload.new) {
            // Update existing feedback
            feedbackRef.current = feedbackRef.current.map((fb) =>
              fb.id === payload.new.id ? { ...fb, ...payload.new } : fb
            )
            onFeedbackUpdate?.(feedbackRef.current)
          } else if (payload.eventType === "DELETE" && payload.old) {
            // Remove deleted feedback
            feedbackRef.current = feedbackRef.current.filter((fb) => fb.id !== payload.old.id)
            onFeedbackUpdate?.(feedbackRef.current)
          }
        },
      })

      channelRef.current = channel
    } catch (err) {
      logger.error("Failed to set up project real-time subscription", err)
      setError("Failed to set up real-time updates")
    }

    // Cleanup subscription on unmount
    return () => {
      if (channelRef.current) {
        unsubscribeFromChannel(channelRef.current)
        channelRef.current = null
      }
    }
  }, [projectId, onMessageUpdate, onDocumentUpdate, onFeedbackUpdate])

  return {
    loading,
    error,
  }
}

