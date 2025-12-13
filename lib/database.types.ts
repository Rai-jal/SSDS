export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      universities: {
        Row: {
          id: string
          name: string
          domain: string
          settings: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          domain: string
          settings?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          domain?: string
          settings?: Json
          created_at?: string
          updated_at?: string
        }
      }
      users: {
        Row: {
          id: string
          university_id: string
          email: string
          password_hash: string
          first_name: string
          last_name: string
          role: "admin" | "supervisor" | "student" | "department_head"
          department: string | null
          department_id: string | null
          student_id: string | null
          is_active: boolean
          last_login: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          university_id: string
          email: string
          password_hash: string
          first_name: string
          last_name: string
          role: "admin" | "supervisor" | "student" | "department_head"
          department?: string | null
          department_id?: string | null
          student_id?: string | null
          is_active?: boolean
          last_login?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          university_id?: string
          email?: string
          password_hash?: string
          first_name?: string
          last_name?: string
          role?: "admin" | "supervisor" | "student"
          department?: string | null
          department_id?: string | null
          student_id?: string | null
          is_active?: boolean
          last_login?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      projects: {
        Row: {
          id: string
          university_id: string
          student_id: string
          supervisor_id: string | null
          title: string
          description: string | null
          status: "active" | "completed" | "suspended"
          progress_percentage: number
          start_date: string | null
          expected_completion_date: string | null
          actual_completion_date: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          university_id: string
          student_id: string
          supervisor_id?: string | null
          title: string
          description?: string | null
          status?: "active" | "completed" | "suspended"
          progress_percentage?: number
          start_date?: string | null
          expected_completion_date?: string | null
          actual_completion_date?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          university_id?: string
          student_id?: string
          supervisor_id?: string | null
          title?: string
          description?: string | null
          status?: "active" | "completed" | "suspended"
          progress_percentage?: number
          start_date?: string | null
          expected_completion_date?: string | null
          actual_completion_date?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      documents: {
        Row: {
          id: string
          project_id: string
          uploaded_by: string | null
          title: string
          file_name: string
          file_path: string
          file_size: number | null
          mime_type: string | null
          version: string
          is_latest: boolean
          created_at: string
        }
        Insert: {
          id?: string
          project_id: string
          uploaded_by?: string | null
          title: string
          file_name: string
          file_path: string
          file_size?: number | null
          mime_type?: string | null
          version?: string
          is_latest?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          project_id?: string
          uploaded_by?: string | null
          title?: string
          file_name?: string
          file_path?: string
          file_size?: number | null
          mime_type?: string | null
          version?: string
          is_latest?: boolean
          created_at?: string
        }
      }
      departments: {
        Row: {
          id: string
          university_id: string
          name: string
          code: string | null
          description: string | null
          head_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          university_id: string
          name: string
          code?: string | null
          description?: string | null
          head_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          university_id?: string
          name?: string
          code?: string | null
          description?: string | null
          head_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      programmes: {
        Row: {
          id: string
          department_id: string
          name: string
          code: string | null
          description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          department_id: string
          name: string
          code?: string | null
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          department_id?: string
          name?: string
          code?: string | null
          description?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          title: string
          content: string
          notification_type: string
          is_read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          content: string
          notification_type?: string
          is_read?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          content?: string
          notification_type?: string
          is_read?: boolean
          created_at?: string
        }
      }
    }
  }
}
