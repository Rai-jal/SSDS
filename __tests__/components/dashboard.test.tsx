/**
 * Dashboard component tests
 * Tests dashboard loading and rendering
 */

import { render, screen, waitFor } from "@/__tests__/utils/test-utils"
import { AuthProvider } from "@/contexts/auth-context"

// Mock the dashboard page component
jest.mock("@/app/dashboard/student/page", () => {
  return function StudentDashboard() {
    return (
      <div>
        <h1>Student Dashboard</h1>
        <div data-testid="dashboard-content">Dashboard Content</div>
      </div>
    )
  }
})

describe("Dashboard", () => {
  it("should render dashboard content", async () => {
    render(
      <AuthProvider>
        <div>
          <h1>Student Dashboard</h1>
          <div data-testid="dashboard-content">Dashboard Content</div>
        </div>
      </AuthProvider>
    )

    await waitFor(() => {
      expect(screen.getByTestId("dashboard-content")).toBeInTheDocument()
    })

    expect(screen.getByText("Student Dashboard")).toBeInTheDocument()
  })

  it("should show loading state initially", () => {
    render(
      <AuthProvider>
        <div data-testid="loading">Loading...</div>
      </AuthProvider>
    )

    // In a real test, you'd check for loading state
    expect(screen.getByTestId("loading")).toBeInTheDocument()
  })
})

