import { NextRequest } from "next/server";
import { POST as respondAssignment } from "@/app/api/assignments/[id]/respond/route";

jest.mock("@/lib/api-auth", () => ({
  requireAuth: jest.fn(),
}));

const { requireAuth } = require("@/lib/api-auth");

function createRequest(body: unknown) {
  // Minimal mock request object for handler
  return {
    json: () => Promise.resolve(body),
  } as unknown as NextRequest;
}

function createChain(overrides: Record<string, any> = {}) {
  const chain: any = {
    select: jest.fn(() => chain),
    update: jest.fn(() => chain),
    insert: jest.fn(() => chain),
    eq: jest.fn(() => chain),
    maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
    single: jest.fn().mockResolvedValue({ data: null, error: null }),
  };

  Object.assign(chain, overrides);

  const originalUpdate = chain.update;
  chain.update = jest.fn((...args: any[]) => {
    // Call original for expectation tracking, always return chain for chaining
    originalUpdate?.(...args);
    return chain;
  });

  const originalEq = chain.eq;
  chain.eq = jest.fn((...args: any[]) => {
    originalEq?.(...args);
    return chain;
  });

  return chain;
}

describe("Assignment response workflow", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("allows supervisor to accept assignment and increments capacity", async () => {
    const assignmentData = {
      id: "assign-1",
      student_id: "student-1",
      supervisor_id: "supervisor-1",
      department_id: "dept-1",
      academic_year_id: "ay-1",
      status: "pending",
    };

    const assignmentQuery = createChain({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      maybeSingle: jest.fn().mockResolvedValue({
        data: assignmentData,
        error: null,
      }),
      update: jest.fn().mockReturnThis(),
    });

    const capacityQuery = createChain({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      maybeSingle: jest.fn().mockResolvedValue({
        data: { supervisor_id: "supervisor-1", current_load: 2, max_capacity: 5 },
        error: null,
      }),
      update: jest.fn().mockResolvedValue({ data: null, error: null }),
    });

    const projectSelectQuery = createChain({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      maybeSingle: jest.fn().mockResolvedValue({
        data: { id: "project-1" },
        error: null,
      }),
    });

    const projectUpdateQuery = createChain({
      update: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
    });

    const notificationsQuery = createChain({
      insert: jest.fn().mockResolvedValue({ data: null, error: null }),
    });

    const supabase = {
      from: jest.fn((table: string) => {
        switch (table) {
          case "supervisor_assignments":
            return assignmentQuery;
          case "supervisor_capacities":
            return capacityQuery;
          case "projects":
            return projectSelectQuery;
          case "notifications":
            return notificationsQuery;
          default:
            return projectUpdateQuery;
        }
      }),
    };

    requireAuth.mockResolvedValue({
      user: { id: "supervisor-1", user_metadata: { role: "supervisor" } },
      supabase,
    });

    const response = await respondAssignment(
      createRequest({ decision: "accept", comment: "Happy to take this on" }),
      { params: { id: "assign-1" } }
    );

    expect(response.status).toBe(200);
    expect(assignmentQuery.update).toHaveBeenCalledWith(
      expect.objectContaining({ status: "accepted" })
    );
    expect(capacityQuery.update).toHaveBeenCalled();
    expect(notificationsQuery.insert).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ user_id: "student-1" }),
      ])
    );
  });

  it("escalates to department head when supervisor declines", async () => {
    const assignmentData = {
      id: "assign-1",
      student_id: "student-1",
      supervisor_id: "supervisor-1",
      department_id: "dept-1",
      academic_year_id: "ay-1",
      status: "pending",
      student: { first_name: "Ada", last_name: "Konneh" },
    };

    const assignmentQuery = createChain({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      maybeSingle: jest.fn().mockResolvedValue({
        data: assignmentData,
        error: null,
      }),
      update: jest.fn().mockReturnThis(),
    });

    const hodsQuery = createChain({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      maybeSingle: jest.fn(),
      order: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      data: [{ id: "hod-1" }],
    });

    hodsQuery.select.mockReturnThis();
    hodsQuery.eq.mockReturnThis();
    hodsQuery.maybeSingle.mockResolvedValue({
      data: { id: "hod-1" },
      error: null,
    });

    const notificationsQuery = createChain({
      insert: jest.fn().mockResolvedValue({ data: null, error: null }),
    });

    let notificationsSent: any[] = [];
    notificationsQuery.insert.mockImplementation((payload: any[]) => {
      notificationsSent = payload;
      return Promise.resolve({ data: null, error: null });
    });

    const supabase = {
      from: jest.fn((table: string) => {
        if (table === "supervisor_assignments") return assignmentQuery;
        if (table === "users") return hodsQuery;
        if (table === "notifications") return notificationsQuery;
        return createChain();
      }),
    };

    requireAuth.mockResolvedValue({
      user: { id: "supervisor-1", user_metadata: { role: "supervisor" } },
      supabase,
    });

    const response = await respondAssignment(
      createRequest({ decision: "decline", comment: "Schedule conflict" }),
      { params: { id: "assign-1" } }
    );

    expect(response.status).toBe(200);
    expect(assignmentQuery.update).toHaveBeenCalledWith(
      expect.objectContaining({ status: "declined" })
    );
    expect(notificationsSent.some((payload) => payload.user_id === "hod-1")).toBe(
      true
    );
    expect(notificationsSent.some((payload) => payload.user_id === "student-1")).toBe(
      true
    );
  });
});


