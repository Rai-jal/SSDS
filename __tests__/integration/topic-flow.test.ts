import { NextRequest } from "next/server";
import { POST as topicDecision } from "@/app/api/topics/[id]/decision/route";

jest.mock("@/lib/api-auth", () => ({
  requireAuth: jest.fn(),
}));

const { requireAuth } = require("@/lib/api-auth");

function createQueryMock(results: {
  maybeSingle?: any;
  single?: any;
  insert?: any;
  upsert?: any;
}) {
  const chain: any = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    in: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    insert: jest.fn(
      results.insert
        ? () => Promise.resolve(results.insert)
        : () => Promise.resolve({ data: null, error: null })
    ),
    upsert: jest.fn(
      results.upsert
        ? () => Promise.resolve(results.upsert)
        : () => Promise.resolve({ data: null, error: null })
    ),
    maybeSingle: jest.fn(
      results.maybeSingle
        ? () => Promise.resolve(results.maybeSingle)
        : () => Promise.resolve({ data: null, error: null })
    ),
    single: jest.fn(
      results.single
        ? () => Promise.resolve(results.single)
        : () => Promise.resolve({ data: null, error: null })
    ),
  };
  return chain;
}

function createRequest(body: unknown) {
  // Minimal mock request object for handler
  return {
    json: () => Promise.resolve(body),
  } as unknown as NextRequest;
}

describe("Topic workflow decisions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("allows supervisor to approve topic and notify student", async () => {
    const topicData = {
      id: "topic-1",
      student_id: "student-1",
      supervisor_id: "supervisor-1",
      academic_year_id: "ay-1",
    };

    const topicSelectQuery = createQueryMock({
      maybeSingle: { data: topicData, error: null },
    });

    const topicUpdateQuery = createQueryMock({
      single: { data: { ...topicData, supervisor_approved: true }, error: null },
    });

    const notificationQuery = createQueryMock({});

    let topicCalls = 0;
    const supabase = {
      from: jest.fn((table: string) => {
        if (table === "topic_submissions") {
          topicCalls += 1;
          return topicCalls === 1 ? topicSelectQuery : topicUpdateQuery;
        }
        if (table === "notifications") {
          return notificationQuery;
        }
        return createQueryMock({});
      }),
    };

    requireAuth.mockResolvedValue({
      user: { id: "supervisor-1", user_metadata: { role: "supervisor" } },
      supabase,
    });

    const response = await topicDecision(
      createRequest({ action: "approve", comments: "Looks good" }),
      { params: { id: "topic-1" } }
    );

    expect(response.status).toBe(200);
    expect(topicSelectQuery.select).toHaveBeenCalled();
    expect(topicUpdateQuery.update).toHaveBeenCalled();
    expect(notificationQuery.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: "student-1",
        title: expect.stringContaining("Supervisor"),
      })
    );
  });

  it("allows department head to approve and assign supervisor", async () => {
    const topicData = {
      id: "topic-1",
      student_id: "student-1",
      supervisor_id: null,
      academic_year_id: "ay-1",
      student: { department_id: "dept-1", department: "CS" },
    };

    const topicSelectQuery = createQueryMock({
      maybeSingle: { data: topicData, error: null },
    });
    const topicUpdateQuery = createQueryMock({
      single: { data: { ...topicData, status: "approved" }, error: null },
    });

    const hodProfileQuery = createQueryMock({
      maybeSingle: {
        data: { department_id: "dept-1", department: "CS" },
        error: null,
      },
    });
    const supervisorProfileQuery = createQueryMock({
      maybeSingle: {
        data: {
          id: "supervisor-2",
          role: "supervisor",
          department_id: "dept-1",
          department: "CS",
        },
        error: null,
      },
    });

    const projectSelectQuery = createQueryMock({
      maybeSingle: { data: { id: "project-1" }, error: null },
    });
    const projectUpdateQuery = createQueryMock({
      single: { data: null, error: null },
    });
    const assignmentUpsertQuery = {
      upsert: jest.fn().mockResolvedValue({ data: null, error: null }),
    };
    const notificationsQuery = createQueryMock({});

    let topicCalls = 0;
    let usersCalls = 0;
    let projectCalls = 0;

    const supabase = {
      from: jest.fn((table: string) => {
        if (table === "topic_submissions") {
          topicCalls += 1;
          return topicCalls === 1 ? topicSelectQuery : topicUpdateQuery;
        }
        if (table === "users") {
          usersCalls += 1;
          return usersCalls === 1 ? hodProfileQuery : supervisorProfileQuery;
        }
        if (table === "projects") {
          projectCalls += 1;
          return projectCalls === 1 ? projectSelectQuery : projectUpdateQuery;
        }
        if (table === "supervisor_assignments") {
          return assignmentUpsertQuery;
        }
        if (table === "notifications") {
          return notificationsQuery;
        }
        return createQueryMock({});
      }),
    };

    requireAuth.mockResolvedValue({
      user: { id: "hod-1", user_metadata: { role: "department_head" } },
      supabase,
    });

    const response = await topicDecision(
      createRequest({
        action: "approve",
        comments: "Proceed to proposal",
        supervisor_id: "00000000-0000-0000-0000-000000000002",
      }),
      { params: { id: "topic-1" } }
    );

    expect(response.status).toBe(200);
    expect(topicUpdateQuery.update).toHaveBeenCalled();
    expect(projectUpdateQuery.update).toHaveBeenCalledWith(
      expect.objectContaining({
        topic_id: "topic-1",
      })
    );
    expect(assignmentUpsertQuery.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        supervisor_id: "00000000-0000-0000-0000-000000000002",
        student_id: "student-1",
      }),
      expect.any(Object)
    );
  });
});


