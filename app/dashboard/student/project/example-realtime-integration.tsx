/**
 * Example: How to integrate real-time updates in Project Detail Page
 * 
 * This is a reference implementation showing how to use useProjectRealtime
 * in your project detail page. Copy and adapt this pattern to your actual page.
 */

"use client"

import { useState, useEffect } from "react"
import { useProjectRealtime } from "@/hooks/use-project-realtime"
import { useAuth } from "@/contexts/auth-context"
import { useProjects } from "@/hooks/use-projects"

// Example component showing real-time integration
export function ProjectDetailWithRealtime({ projectId }: { projectId: string }) {
  const { user } = useAuth()
  const userRole = user?.user_metadata?.role || "student"
  const { projects } = useProjects(user?.id, userRole)
  
  const [messages, setMessages] = useState<any[]>([])
  const [documents, setDocuments] = useState<any[]>([])
  const [feedback, setFeedback] = useState<any[]>([])

  // Get project from projects list
  const project = projects.find((p) => p.id === projectId)

  // Set up real-time subscriptions
  const { loading, error } = useProjectRealtime({
    projectId,
    onMessageUpdate: (newMessages) => {
      setMessages(newMessages)
      // Messages update automatically in real-time
    },
    onDocumentUpdate: (newDocuments) => {
      setDocuments(newDocuments)
      // Documents update automatically when:
      // - New document uploaded
      // - Document status changed
      // - Feedback added to document
    },
    onFeedbackUpdate: (newFeedback) => {
      setFeedback(newFeedback)
      // Feedback updates automatically when supervisor provides feedback
    },
  })

  // Fetch initial data (handled by hook, but you can also fetch here)
  useEffect(() => {
    if (!projectId) return

    // Fetch messages
    fetch(`/api/projects/${projectId}/messages`)
      .then((res) => res.json())
      .then(setMessages)
      .catch(console.error)

    // Fetch documents (already handled by hook, but shown for reference)
    // Documents are fetched by useProjectRealtime hook
  }, [projectId])

  if (loading) {
    return <div>Loading project...</div>
  }

  if (error) {
    return <div>Error: {error}</div>
  }

  return (
    <div>
      <h1>Project: {project?.title}</h1>
      
      {/* Messages - Updates in real-time */}
      <section>
        <h2>Messages ({messages.length})</h2>
        {messages.map((msg) => (
          <div key={msg.id}>{msg.content}</div>
        ))}
      </section>

      {/* Documents - Updates in real-time */}
      <section>
        <h2>Documents ({documents.length})</h2>
        {documents.map((doc) => (
          <div key={doc.id}>
            {doc.title}
            {doc.feedback && <span>New feedback!</span>}
          </div>
        ))}
      </section>

      {/* Feedback - Updates in real-time */}
      <section>
        <h2>Feedback ({feedback.length})</h2>
        {feedback.map((fb) => (
          <div key={fb.id}>{fb.content}</div>
        ))}
      </section>
    </div>
  )
}

/**
 * Usage in your actual page:
 * 
 * import { useProjectRealtime } from "@/hooks/use-project-realtime"
 * 
 * function YourProjectPage() {
 *   const projectId = "your-project-id"
 *   const [messages, setMessages] = useState([])
 *   
 *   useProjectRealtime({
 *     projectId,
 *     onMessageUpdate: setMessages,
 *   })
 *   
 *   // Messages will update automatically when new messages arrive
 * }
 */

