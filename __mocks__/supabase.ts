/**
 * Mock Supabase client for testing
 * This allows us to test components and hooks without connecting to the actual database
 */

import type { SupabaseClient, User, Session } from '@supabase/supabase-js'

// Mock user data
export const mockUser: User = {
  id: 'test-user-id',
  email: 'test@example.com',
  app_metadata: {},
  user_metadata: {
    role: 'student',
    name: 'Test User',
  },
  aud: 'authenticated',
  created_at: new Date().toISOString(),
  confirmed_at: new Date().toISOString(),
  last_sign_in_at: new Date().toISOString(),
}

// Mock session data
export const mockSession: Session = {
  access_token: 'mock-access-token',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  refresh_token: 'mock-refresh-token',
  user: mockUser,
}

// Mock auth methods
const createMockAuth = () => {
  let currentSession: Session | null = mockSession
  let currentUser: User | null = mockUser
  const listeners: Array<(event: string, session: Session | null) => void> = []

  return {
    getSession: jest.fn(async () => ({
      data: { session: currentSession },
      error: null,
    })),
    getUser: jest.fn(async () => ({
      data: { user: currentUser },
      error: null,
    })),
    signInWithPassword: jest.fn(async ({ email, password }: { email: string; password: string }) => {
      if (email === 'test@example.com' && password === 'password123') {
        currentSession = mockSession
        currentUser = mockUser
        listeners.forEach((listener) => listener('SIGNED_IN', currentSession))
        return { data: { user: currentUser, session: currentSession }, error: null }
      }
      return {
        data: { user: null, session: null },
        error: { message: 'Invalid login credentials' },
      }
    }),
    signUp: jest.fn(async ({ email, password }: { email: string; password: string }) => {
      const newUser = { ...mockUser, email, id: `new-user-${Date.now()}` }
      currentUser = newUser
      currentSession = { ...mockSession, user: newUser }
      listeners.forEach((listener) => listener('SIGNED_UP', currentSession))
      return { data: { user: newUser, session: currentSession }, error: null }
    }),
    signOut: jest.fn(async () => {
      currentSession = null
      currentUser = null
      listeners.forEach((listener) => listener('SIGNED_OUT', null))
      return { error: null }
    }),
    resetPasswordForEmail: jest.fn(async (email: string) => {
      return { data: {}, error: null }
    }),
    updateUser: jest.fn(async (updates: { password?: string }) => {
      if (updates.password) {
        return { data: { user: currentUser }, error: null }
      }
      return { data: { user: currentUser }, error: null }
    }),
    onAuthStateChange: jest.fn((callback: (event: string, session: Session | null) => void) => {
      listeners.push(callback)
      // Immediately call with current state
      callback('INITIAL_SESSION', currentSession)
      return {
        data: {
          subscription: {
            unsubscribe: jest.fn(() => {
              const index = listeners.indexOf(callback)
              if (index > -1) {
                listeners.splice(index, 1)
              }
            }),
          },
        },
      }
    }),
    // Helper methods for testing
    _setSession: (session: Session | null) => {
      currentSession = session
      currentUser = session?.user || null
    },
    _setUser: (user: User | null) => {
      currentUser = user
      if (currentSession) {
        currentSession.user = user!
      }
    },
    _triggerAuthEvent: (event: string, session: Session | null) => {
      listeners.forEach((listener) => listener(event, session))
    },
  }
}

// Mock database methods
const createMockDatabase = () => {
  const mockProjects = [
    {
      id: '1',
      title: 'Test Project',
      description: 'Test Description',
      student_id: 'test-user-id',
      supervisor_id: 'supervisor-id',
      status: 'in_progress',
      created_at: new Date().toISOString(),
    },
  ]

  const mockDocuments = [
    {
      id: '1',
      project_id: '1',
      title: 'Test Document',
      file_path: 'test/path.pdf',
      uploaded_at: new Date().toISOString(),
    },
  ]

  return {
    from: jest.fn((table: string) => ({
      select: jest.fn((columns?: string) => ({
        eq: jest.fn((column: string, value: any) => ({
          data: table === 'projects' ? mockProjects : mockDocuments,
          error: null,
        })),
        data: table === 'projects' ? mockProjects : mockDocuments,
        error: null,
      })),
      insert: jest.fn((data: any) => ({
        select: jest.fn(() => ({
          single: jest.fn(() => ({
            data: { ...data, id: 'new-id', created_at: new Date().toISOString() },
            error: null,
          })),
        })),
      })),
      update: jest.fn((data: any) => ({
        eq: jest.fn(() => ({
          data: { ...data },
          error: null,
        })),
      })),
      delete: jest.fn(() => ({
        eq: jest.fn(() => ({
          data: null,
          error: null,
        })),
      })),
    })),
    storage: {
      from: jest.fn(() => ({
        upload: jest.fn(() => ({
          data: { path: 'uploaded/path.pdf' },
          error: null,
        })),
        getPublicUrl: jest.fn((path: string) => ({
          data: { publicUrl: `https://example.com/storage/${path}` },
        })),
      })),
    },
  }
}

// Create mock Supabase client
export const createMockSupabaseClient = (): Partial<SupabaseClient> => {
  const auth = createMockAuth()
  const database = createMockDatabase()

  return {
    auth: auth as any,
    ...database,
  } as Partial<SupabaseClient>
}

// Default export for module mocking
export default createMockSupabaseClient

