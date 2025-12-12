"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/auth-context"

interface Project {
  id: string
  title: string
  description?: string
  status: "active" | "completed" | "suspended"
  progress_percentage: number
  student_id: string
  supervisor_id?: string
  created_at: string
  updated_at: string
}

export function useProjects(userId: string | undefined, role: string | undefined) {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setLoading(true)
        setError(null)

        // Fetch projects from API
        const response = await fetch("/api/projects")
        
        if (!response.ok) {
          throw new Error(`Failed to fetch projects: ${response.statusText}`)
        }
        
        const data = await response.json()
        setProjects(data || [])
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch projects")
      } finally {
        setLoading(false)
      }
    }

    if (userId && role) {
      fetchProjects()
    } else {
      setLoading(false)
    }
  }, [userId, role])

  const addProject = (newProject: Project) => {
    setProjects((prev) => [...prev, newProject])
  }

  const updateProject = (projectId: string, updates: Partial<Project>) => {
    setProjects((prev) =>
      prev.map((project) =>
        project.id === projectId ? { ...project, ...updates } : project
      )
    )
  }

  const deleteProject = (projectId: string) => {
    setProjects((prev) => prev.filter((project) => project.id !== projectId))
  }

  return {
    projects,
    loading,
    error,
    addProject,
    updateProject,
    deleteProject,
  }
}
