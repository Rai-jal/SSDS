/**
 * Test utilities for rendering components with providers
 */

import React from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { AuthProvider } from '@/contexts/auth-context'
import { createMockSupabaseClient } from '@/__mocks__/supabase'

// Mock Supabase client
jest.mock('@/lib/supabase', () => ({
  createSupabaseBrowserClient: jest.fn(() => createMockSupabaseClient()),
}))

interface AllTheProvidersProps {
  children: React.ReactNode
}

/**
 * Wrapper component that includes all necessary providers for testing
 */
function AllTheProviders({ children }: AllTheProvidersProps) {
  return <AuthProvider>{children}</AuthProvider>
}

/**
 * Custom render function that includes all providers
 * Use this instead of the default render from @testing-library/react
 */
const customRender = (
  ui: React.ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) => render(ui, { wrapper: AllTheProviders, ...options })

// Re-export everything from @testing-library/react
export * from '@testing-library/react'
export { customRender as render }

/**
 * Helper to create a mock user for testing
 */
export const createMockUser = (overrides?: Partial<typeof import('@/__mocks__/supabase').mockUser>) => {
  const { mockUser } = require('@/__mocks__/supabase')
  return { ...mockUser, ...overrides }
}

/**
 * Helper to wait for async operations in tests
 */
export const waitForAsync = () => new Promise((resolve) => setTimeout(resolve, 0))

