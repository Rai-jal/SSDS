import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/api-auth"
import { handleApiError } from "@/lib/api-errors"
import { serverLogger } from "@/lib/logger"

// GET - Fetch all calendar events for admin (meetings and milestones)
export async function GET(request: NextRequest) {
  try {
    // Require admin role
    const { user, supabase } = await requireAuth(request, "admin")

    // Fetch all meetings
    const { data: meetings, error: meetingsError } = await supabase
      .from("meetings")
      .select(`
        *,
        student:student_id (
          id,
          first_name,
          last_name
        ),
        supervisor:supervisor_id (
          id,
          first_name,
          last_name
        ),
        project:project_id (
          id,
          title
        )
      `)
      .order("scheduled_at", { ascending: true })

    if (meetingsError) {
      serverLogger.error("Failed to fetch meetings", meetingsError, { userId: user.id })
      return NextResponse.json({ error: "Failed to fetch meetings" }, { status: 500 })
    }

    // Fetch all milestones with due dates
    const { data: milestones, error: milestonesError } = await supabase
      .from("milestones")
      .select(`
        *,
        project:project_id (
          id,
          title,
          student:student_id (
            id,
            first_name,
            last_name
          )
        )
      `)
      .not("due_date", "is", null)
      .order("due_date", { ascending: true })

    if (milestonesError) {
      serverLogger.error("Failed to fetch milestones", milestonesError, { userId: user.id })
      return NextResponse.json({ error: "Failed to fetch milestones" }, { status: 500 })
    }

    // Transform meetings into calendar events
    const meetingEvents = (meetings || []).map((meeting: any) => {
      const scheduledDate = new Date(meeting.scheduled_at)
      const endTime = new Date(scheduledDate.getTime() + (meeting.duration_minutes || 60) * 60000)
      
      const studentName = meeting.student
        ? `${meeting.student.first_name} ${meeting.student.last_name}`
        : null

      return {
        id: meeting.id,
        title: meeting.title,
        type: mapMeetingTypeToEventType(meeting.meeting_type),
        date: scheduledDate.toISOString().split("T")[0],
        time: formatTimeRange(scheduledDate, endTime),
        location: meeting.location || "TBD",
        attendees: getMeetingAttendees(meeting),
        student: studentName,
        status: mapMeetingStatus(meeting.status),
        priority: getPriorityFromMeeting(meeting),
        description: meeting.description,
        scheduled_at: meeting.scheduled_at,
        duration_minutes: meeting.duration_minutes,
      }
    })

    // Transform milestones into calendar events
    const milestoneEvents = (milestones || [])
      .filter((milestone: any) => milestone.due_date)
      .map((milestone: any) => {
        const dueDate = new Date(milestone.due_date)
        const studentName = milestone.project?.student
          ? `${milestone.project.student.first_name} ${milestone.project.student.last_name}`
          : null

        return {
          id: milestone.id,
          title: `${milestone.title} - ${milestone.project?.title || "Project"}`,
          type: "deadline",
          date: dueDate.toISOString().split("T")[0],
          time: "11:59 PM",
          location: "Submission Portal",
          attendees: studentName ? [studentName] : [],
          student: studentName,
          status: mapMilestoneStatus(milestone.status),
          priority: milestone.status === "overdue" ? "high" : milestone.status === "pending" ? "medium" : "low",
          description: milestone.description,
          due_date: milestone.due_date,
        }
      })

    // Combine and sort all events
    const allEvents = [...meetingEvents, ...milestoneEvents].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    )

    return NextResponse.json(allEvents)
  } catch (error) {
    if (error instanceof NextResponse) {
      return error
    }
    return handleApiError(error, { path: "/api/admin/calendar", operation: "GET" })
  }
}

// Helper functions
function mapMeetingTypeToEventType(meetingType: string): string {
  switch (meetingType) {
    case "supervision":
      return "supervision"
    case "progress-review":
      return "review"
    case "final-review":
      return "defense"
    default:
      return "supervision"
  }
}

function mapMeetingStatus(status: string): string {
  switch (status) {
    case "scheduled":
      return "confirmed"
    case "completed":
      return "completed"
    case "cancelled":
      return "cancelled"
    case "rescheduled":
      return "pending"
    default:
      return "pending"
  }
}

function mapMilestoneStatus(status: string): string {
  switch (status) {
    case "completed":
      return "completed"
    case "in-progress":
      return "confirmed"
    case "overdue":
      return "overdue"
    case "pending":
    default:
      return "pending"
  }
}

function getPriorityFromMeeting(meeting: any): string {
  const scheduledDate = new Date(meeting.scheduled_at)
  const now = new Date()
  const daysUntil = (scheduledDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)

  if (meeting.meeting_type === "final-review") {
    return "high"
  }
  if (daysUntil <= 1) {
    return "high"
  }
  if (daysUntil <= 7) {
    return "medium"
  }
  return "low"
}

function getMeetingAttendees(meeting: any): string[] {
  const attendees: string[] = []
  
  if (meeting.supervisor) {
    attendees.push(`Dr. ${meeting.supervisor.first_name} ${meeting.supervisor.last_name}`)
  }
  
  if (meeting.student) {
    attendees.push(`${meeting.student.first_name} ${meeting.student.last_name}`)
  }

  return attendees.length > 0 ? attendees : ["TBD"]
}

function formatTimeRange(start: Date, end: Date): string {
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
  }
  return `${formatTime(start)} - ${formatTime(end)}`
}

