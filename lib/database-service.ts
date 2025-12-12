import { createServerSupabaseClient } from "./supabase-server"
import type { SupabaseClient } from "@supabase/supabase-js"
import type { Database } from "./database.types"
import { serverLogger } from "./logger"

export type Tables = Database["public"]["Tables"]
export type User = Tables["users"]["Row"]
export type Project = Tables["projects"]["Row"]
export type Document = Tables["documents"]["Row"]
export type Notification = Tables["notifications"]["Row"]

// New types for university features
export type AcademicYear = {
  id: string
  university_id: string
  name: string
  start_date: string
  end_date: string
  is_active: boolean
  semester_type: string
  settings: any
  created_at: string
  updated_at: string
}

export type Submission = {
  id: string
  project_id: string
  submission_type_id: string
  academic_year_id?: string | null
  academic_period_id?: string | null
  submitted_by: string
  title: string
  version: string
  status: string
  submission_date?: string | null
  deadline_date?: string | null
  review_deadline?: string | null
  reviewer_id?: string | null
  review_notes?: string | null
  feedback?: string | null
  is_late: boolean
  created_at: string
  updated_at: string
}

export type Committee = {
  id: string
  university_id: string
  project_id: string
  name: string
  committee_type: string
  purpose?: string | null
  status: string
  scheduled_date?: string | null
  location?: string | null
  meeting_link?: string | null
  duration_minutes: number
  chair_id?: string | null
  secretary_id?: string | null
  created_at: string
  updated_at: string
}

export type Grade = {
  id: string
  project_id: string
  submission_id?: string | null
  committee_id?: string | null
  grading_criteria_id: string
  graded_by: string
  score: number
  max_score: number
  percentage: number
  letter_grade?: string | null
  feedback?: string | null
  rubric_scores?: any
  is_final: boolean
  is_published: boolean
  created_at: string
  updated_at: string
}

export class DatabaseService {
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
  async getUsersByUniversity(universityId: string) {
    const supabase = await this.getClient()
    let query = supabase.from("users").select("*").eq("university_id", universityId).eq("is_active", true)
    
    // Add role filter if needed
    // query = query.eq("role", "student")
    
    const { data, error } = await query
    
    if (error) {
      serverLogger.error("Error fetching users", error, { universityId })
      throw error
    }
    
    return data || []
  }

  async getUserById(id: string) {
    const supabase = await this.getClient()
    const { data, error } = await supabase.from("users").select("*").eq("id", id).single()
    
    if (error) {
      serverLogger.error("Error fetching user", error, { userId: id })
      throw error
    }
    
    return data
  }

  async createUser(userData: any) {
    const supabase = await this.getClient()
    const { data, error } = await supabase.from("users").insert(userData).select().single()
    
    if (error) {
      serverLogger.error("Error creating user", error, { userData })
      throw error
    }
    
    return data
  }

  // Project operations
  async getProjectsByUser(userId: string, role: string) {
    const supabase = await this.getClient()
    let query = supabase
      .from("projects")
      .select(`
        *,
        student:users!projects_student_id_fkey(first_name, last_name, email),
        supervisor:users!projects_supervisor_id_fkey(first_name, last_name, email)
      `)

    if (role === "student") {
      query = query.eq("student_id", userId)
    } else if (role === "supervisor") {
      query = query.eq("supervisor_id", userId)
    }

    const { data, error } = await query

    if (error) {
      serverLogger.error("Error fetching projects", error, { userId, role })
      throw error
    }

    return data || []
  }

  async getProjectById(projectId: string) {
    const supabase = await this.getClient()
    const { data, error } = await supabase
      .from("projects")
      .select(`
        *,
        student:users!projects_student_id_fkey(first_name, last_name, email),
        supervisor:users!projects_supervisor_id_fkey(first_name, last_name, email)
      `)
      .eq("id", projectId)
      .single()

    if (error) {
      serverLogger.error("Error fetching project", error, { projectId })
      throw error
    }

    return data
  }

  async createProject(projectData: any) {
    const supabase = await this.getClient()
    const { data, error } = await supabase
      .from("projects")
      .insert(projectData)
      .select()
      .single()

    if (error) {
      serverLogger.error("Error creating project", error, { projectData })
      throw error
    }

    return data
  }

  // Document operations
  async getDocumentsByProject(projectId: string) {
    const supabase = await this.getClient()
    const { data, error } = await supabase
      .from("documents")
      .select(`
        *,
        uploaded_by:users(first_name, last_name)
      `)
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })

    if (error) {
      serverLogger.error("Error fetching documents", error, { projectId })
      throw error
    }

    return data || []
  }

  async uploadDocument(file: File, projectId: string, userId: string) {
    const supabase = await this.getClient()
    
    // Upload file to storage
    const fileName = `${Date.now()}-${file.name}`
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("documents")
      .upload(fileName, file)

    if (uploadError) {
      serverLogger.error("Error uploading file", uploadError, { projectId, fileName })
      throw uploadError
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from("documents")
      .getPublicUrl(fileName)

    // Save document record to database
    const documentData = {
      project_id: projectId,
      uploaded_by: userId,
      title: file.name,
      file_name: fileName,
      file_path: urlData.publicUrl,
      file_size: file.size,
      mime_type: file.type,
    }

    const { data, error } = await supabase
      .from("documents")
      .insert(documentData)
      .select()
      .single()

    if (error) {
      serverLogger.error("Error saving document record", error, { projectId, userId })
      throw error
    }

    return data
  }

  // Notification operations
  async getNotificationsByUser(userId: string) {
    const supabase = await this.getClient()
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50)

    if (error) {
      serverLogger.error("Error fetching notifications", error, { userId })
      throw error
    }

    return data || []
  }

  async createNotification(notificationData: any) {
    const supabase = await this.getClient()
    const { data, error } = await supabase.from("notifications").insert(notificationData).select().single()
    
    if (error) {
      serverLogger.error("Error creating notification", error, { notificationData })
      throw error
    }
    
    return data
  }

  async markNotificationAsRead(notificationId: string) {
    const supabase = await this.getClient()
    const { data, error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notificationId)
      .select()
      .single()

    if (error) {
      serverLogger.error("Error marking notification as read", error, { notificationId })
      throw error
    }

    return data
  }

  // Real-time subscriptions
  subscribeToProjects(callback: (payload: any) => void) {
    return this.getClient().then(supabase => {
      return supabase
        .channel("projects")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "projects" },
          callback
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
            event: "*", 
            schema: "public", 
            table: "notifications",
            filter: `user_id=eq.${userId}`
          },
          callback
        )
        .subscribe()
    })
  }

  // Academic Year operations
  async getAcademicYearsByUniversity(universityId: string, includeInactive = false) {
    const supabase = await this.getClient()
    let query = supabase
      .from("academic_years")
      .select("*")
      .eq("university_id", universityId)
      .order("start_date", { ascending: false })

    if (!includeInactive) {
      query = query.eq("is_active", true)
    }

    const { data, error } = await query

    if (error) {
      serverLogger.error("Error fetching academic years", error, { universityId })
      throw error
    }

    return data || []
  }

  async getActiveAcademicYear(universityId: string) {
    const supabase = await this.getClient()
    const { data, error } = await supabase
      .from("academic_years")
      .select("*")
      .eq("university_id", universityId)
      .eq("is_active", true)
      .single()

    if (error && error.code !== "PGRST116") {
      serverLogger.error("Error fetching active academic year", error, { universityId })
      throw error
    }

    return data
  }

  // Submission operations
  async getSubmissionsByProject(projectId: string) {
    const supabase = await this.getClient()
    const { data, error } = await supabase
      .from("submissions")
      .select(`
        *,
        submission_type:submission_types(*)
      `)
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })

    if (error) {
      serverLogger.error("Error fetching submissions", error, { projectId })
      throw error
    }

    return data || []
  }

  // Committee operations
  async getCommitteesByProject(projectId: string) {
    const supabase = await this.getClient()
    const { data, error } = await supabase
      .from("committees")
      .select(`
        *,
        members:committee_members(
          *,
          user:users(id, first_name, last_name, email)
        )
      `)
      .eq("project_id", projectId)
      .order("scheduled_date", { ascending: false })

    if (error) {
      serverLogger.error("Error fetching committees", error, { projectId })
      throw error
    }

    return data || []
  }

  // Grade operations
  async getGradesByProject(projectId: string, publishedOnly = false) {
    const supabase = await this.getClient()
    let query = supabase
      .from("grades")
      .select(`
        *,
        grading_criteria:grading_criteria(*)
      `)
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })

    if (publishedOnly) {
      query = query.eq("is_published", true)
    }

    const { data, error } = await query

    if (error) {
      serverLogger.error("Error fetching grades", error, { projectId })
      throw error
    }

    return data || []
  }

  async getProjectFinalGrade(projectId: string) {
    const supabase = await this.getClient()
    const { data, error } = await supabase
      .from("project_grades")
      .select("*")
      .eq("project_id", projectId)
      .single()

    if (error && error.code !== "PGRST116") {
      serverLogger.error("Error fetching project grade", error, { projectId })
      throw error
    }

    return data
  }
}

export const db = new DatabaseService()
