import { createServerSupabaseClient } from "./supabase-server"
import type { SupabaseClient } from "@supabase/supabase-js"

export interface University {
  id: string
  name: string
  domain: string
  settings: Record<string, any>
  created_at: string
  updated_at: string
}

export interface User {
  id: string
  university_id: string
  email: string
  first_name: string
  last_name: string
  role: "admin" | "supervisor" | "student"
  department?: string
  student_id?: string
  is_active: boolean
  last_login?: string
  created_at: string
  updated_at: string
}

export interface Project {
  id: string
  university_id: string
  student_id: string
  supervisor_id?: string
  title: string
  description?: string
  status: "active" | "completed" | "suspended"
  progress_percentage: number
  start_date?: string
  expected_completion_date?: string
  actual_completion_date?: string
  created_at: string
  updated_at: string
}

export class Database {
  private supabase: SupabaseClient

  constructor() {
    // Initialize the client - this will be awaited when used
    this.supabase = null as any // Will be set in async methods
  }

  private async getClient(): Promise<SupabaseClient> {
    if (!this.supabase) {
      this.supabase = await createServerSupabaseClient()
    }
    return this.supabase
  }

  // User operations
  async getUsers(universityId: string, role?: string) {
    const supabase = await this.getClient()
    let query = supabase.from("users").select("*").eq("university_id", universityId).eq("is_active", true)

    if (role) {
      query = query.eq("role", role)
    }

    const { data, error } = await query
    if (error) throw error
    return data
  }

  async getUserById(id: string) {
    const supabase = await this.getClient()
    const { data, error } = await supabase.from("users").select("*").eq("id", id).single()

    if (error) throw error
    return data
  }

  async createUser(userData: any) {
    const supabase = await this.getClient()
    const { data, error } = await supabase.from("users").insert(userData).select().single()

    if (error) throw error
    return data
  }

  async updateUser(id: string, updates: any) {
    const supabase = await this.getClient()
    const { data, error } = await supabase.from("users").update(updates).eq("id", id).select().single()

    if (error) throw error
    return data
  }

  // Project operations
  async getProjects(universityId: string) {
    const supabase = await this.getClient()
    const { data, error } = await supabase
      .from("projects")
      .select(`
        *,
        student:users!projects_student_id_fkey(first_name, last_name, email),
        supervisor:users!projects_supervisor_id_fkey(first_name, last_name, email)
      `)
      .eq("university_id", universityId)

    if (error) throw error
    return data
  }

  async getProjectsByStudent(studentId: string) {
    const supabase = await this.getClient()
    const { data, error } = await supabase
      .from("projects")
      .select(`
        *,
        supervisor:users!projects_supervisor_id_fkey(first_name, last_name, email),
        milestones(*)
      `)
      .eq("student_id", studentId)

    if (error) throw error
    return data
  }

  async getProjectsBySupervisor(supervisorId: string) {
    const supabase = await this.getClient()
    const { data, error } = await supabase
      .from("projects")
      .select(`
        *,
        student:users!projects_student_id_fkey(first_name, last_name, email),
        milestones(*)
      `)
      .eq("supervisor_id", supervisorId)

    if (error) throw error
    return data
  }

  async createProject(projectData: any) {
    const supabase = await this.getClient()
    const { data, error } = await supabase.from("projects").insert(projectData).select().single()

    if (error) throw error
    return data
  }

  // Document operations
  async getDocuments(projectId: string) {
    const supabase = await this.getClient()
    const { data, error } = await supabase
      .from("documents")
      .select(`
        *,
        uploaded_by:users(first_name, last_name)
      `)
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })

    if (error) throw error
    return data
  }

  async uploadDocument(file: File, projectId: string, uploadedBy: string) {
    const supabase = await this.getClient()
    
    // Upload file to Supabase Storage
    const fileName = `${Date.now()}-${file.name}`
    const filePath = `documents/${projectId}/${fileName}`

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("documents")
      .upload(filePath, file)

    if (uploadError) throw uploadError

    // Save document metadata
    const { data, error } = await supabase
      .from("documents")
      .insert({
        project_id: projectId,
        uploaded_by: uploadedBy,
        title: file.name,
        file_name: file.name,
        file_path: filePath,
        file_size: file.size,
        mime_type: file.type,
        version: "1.0",
      })
      .select()
      .single()

    if (error) throw error
    return data
  }

  // Notification operations
  async getNotifications(userId: string) {
    const supabase = await this.getClient()
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })

    if (error) throw error
    return data
  }

  async createNotification(notificationData: {
    user_id: string
    title: string
    content: string
    notification_type: string
  }) {
    const supabase = await this.getClient()
    const { data, error } = await supabase.from("notifications").insert(notificationData).select().single()

    if (error) throw error
    return data
  }

  async markNotificationAsRead(id: string) {
    const supabase = await this.getClient()
    const { data, error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id)
      .select()
      .single()

    if (error) throw error
    return data
  }

  // Real-time subscriptions
  subscribeToProjects(universityId: string, callback: (payload: any) => void) {
    return this.getClient().then(supabase => {
      return supabase
        .channel("projects")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "projects",
            filter: `university_id=eq.${universityId}`,
          },
          callback,
        )
        .subscribe()
    })
  }

  subscribeToNotifications(userId: string, callback: (payload: any) => void) {
    return this.getClient().then(supabase => {
      return supabase
        .channel("notifications")
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "notifications",
            filter: `user_id=eq.${userId}`,
          },
          callback,
        )
        .subscribe()
    })
  }
}

export const db = new Database()
