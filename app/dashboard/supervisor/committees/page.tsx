/**
 * Committee Management Page
 * Supervisor/Admin page for managing committees
 */

"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  Users,
  Plus,
  Calendar,
  MapPin,
  Video,
  CheckCircle,
  XCircle,
  Clock,
  Loader2,
  UserPlus,
} from "lucide-react"
import { SupervisorSidebar } from "@/components/supervisor-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { AuthGuard } from "@/components/auth-guard"
import { useToast } from "@/components/ui/use-toast"
import { fetchWithCsrf } from "@/lib/csrf-client"

interface Committee {
  id: string
  project_id: string
  name: string
  committee_type: string
  purpose?: string
  status: string
  scheduled_date?: string | null
  location?: string | null
  meeting_link?: string | null
  duration_minutes: number
  chair_id?: string | null
  secretary_id?: string | null
  project?: {
    id: string
    title: string
    student?: {
      first_name: string
      last_name: string
    }
  }
  members?: CommitteeMember[]
}

interface CommitteeMember {
  id: string
  user_id: string
  role: string
  is_required: boolean
  attendance_status: string
  user?: {
    id: string
    first_name: string
    last_name: string
    email: string
  }
}

interface Project {
  id: string
  title: string
  student?: {
    first_name: string
    last_name: string
  }
}

interface User {
  id: string
  first_name: string
  last_name: string
  email: string
  role: string
}

export default function CommitteesPage() {
  const { toast } = useToast()
  const [committees, setCommittees] = useState<Committee[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isMemberDialogOpen, setIsMemberDialogOpen] = useState(false)
  const [selectedCommittee, setSelectedCommittee] = useState<Committee | null>(null)
  const [formData, setFormData] = useState({
    project_id: "",
    name: "",
    committee_type: "defense",
    purpose: "",
    scheduled_date: "",
    location: "",
    meeting_link: "",
    duration_minutes: 120,
    chair_id: "",
    secretary_id: "",
    members: [] as string[],
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [committeesRes, projectsRes, usersRes] = await Promise.all([
        fetchWithCsrf("/api/committees"),
        fetchWithCsrf("/api/projects"),
        fetchWithCsrf("/api/admin/users"),
      ])

      if (committeesRes.ok) {
        const committeesData = await committeesRes.json()
        setCommittees(committeesData)
      }

      if (projectsRes.ok) {
        const projectsData = await projectsRes.json()
        setProjects(projectsData)
      }

      if (usersRes.ok) {
        const usersData = await usersRes.json()
        // Filter to supervisors and admins for committee members
        setUsers(usersData.filter((u: User) => u.role === "supervisor" || u.role === "admin"))
      }
    } catch (error) {
      console.error("Error fetching data:", error)
      toast({
        title: "Error",
        description: "Failed to load data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleCreateCommittee = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const membersData = formData.members.map((userId) => ({
        user_id: userId,
        role: "member",
        is_required: true,
      }))

      const response = await fetchWithCsrf("/api/committees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          scheduled_date: formData.scheduled_date || null,
          location: formData.location || null,
          meeting_link: formData.meeting_link || null,
          chair_id: formData.chair_id || null,
          secretary_id: formData.secretary_id || null,
          members: membersData,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || "Failed to create committee")
      }

      toast({
        title: "Success",
        description: "Committee created successfully",
      })
      setIsDialogOpen(false)
      setFormData({
        project_id: "",
        name: "",
        committee_type: "defense",
        purpose: "",
        scheduled_date: "",
        location: "",
        meeting_link: "",
        duration_minutes: 120,
        chair_id: "",
        secretary_id: "",
        members: [],
      })
      fetchData()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create committee",
        variant: "destructive",
      })
    }
  }

  const handleAddMember = async (committeeId: string, userId: string) => {
    try {
      const response = await fetchWithCsrf(`/api/committees/${committeeId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || "Failed to add member")
      }

      toast({
        title: "Success",
        description: "Member added successfully",
      })
      fetchData()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to add member",
        variant: "destructive",
      })
    }
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive"; icon: any }> = {
      forming: { variant: "secondary", icon: Users },
      formed: { variant: "default", icon: CheckCircle },
      scheduled: { variant: "default", icon: Calendar },
      "in-progress": { variant: "default", icon: Clock },
      completed: { variant: "default", icon: CheckCircle },
      cancelled: { variant: "destructive", icon: XCircle },
    }

    const config = variants[status] || { variant: "secondary" as const, icon: Users }
    const Icon = config.icon

    return (
      <Badge variant={config.variant}>
        <Icon className="mr-1 h-3 w-3" />
        {status.replace("-", " ")}
      </Badge>
    )
  }

  return (
    <AuthGuard requiredRole={["supervisor", "admin"]}>
      <SidebarProvider>
        <div className="flex min-h-screen w-full">
          <SupervisorSidebar />
          <div className="flex-1 flex flex-col">
            <header className="flex h-16 items-center gap-4 border-b px-6">
              <SidebarTrigger />
              <h1 className="text-2xl font-semibold">Committee Management</h1>
            </header>

            <main className="flex-1 p-6">
              <div className="mb-6 flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-semibold">Committees</h2>
                  <p className="text-sm text-muted-foreground">
                    Manage defense and examination committees
                  </p>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="mr-2 h-4 w-4" />
                      New Committee
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Create Committee</DialogTitle>
                      <DialogDescription>
                        Create a new committee for project defense or examination
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateCommittee}>
                      <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                          <Label htmlFor="project_id">Project</Label>
                          <Select
                            value={formData.project_id}
                            onValueChange={(value) =>
                              setFormData({ ...formData, project_id: value })
                            }
                            required
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select project" />
                            </SelectTrigger>
                            <SelectContent>
                              {projects.map((project) => (
                                <SelectItem key={project.id} value={project.id}>
                                  {project.title}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="name">Committee Name</Label>
                          <Input
                            id="name"
                            placeholder="e.g., Thesis Defense Committee"
                            value={formData.name}
                            onChange={(e) =>
                              setFormData({ ...formData, name: e.target.value })
                            }
                            required
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="committee_type">Committee Type</Label>
                          <Select
                            value={formData.committee_type}
                            onValueChange={(value) =>
                              setFormData({ ...formData, committee_type: value })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="proposal">Proposal</SelectItem>
                              <SelectItem value="progress">Progress Review</SelectItem>
                              <SelectItem value="defense">Defense</SelectItem>
                              <SelectItem value="examination">Examination</SelectItem>
                              <SelectItem value="advisory">Advisory</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="purpose">Purpose</Label>
                          <Textarea
                            id="purpose"
                            placeholder="Committee purpose and objectives"
                            value={formData.purpose}
                            onChange={(e) =>
                              setFormData({ ...formData, purpose: e.target.value })
                            }
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="grid gap-2">
                            <Label htmlFor="scheduled_date">Scheduled Date & Time</Label>
                            <Input
                              id="scheduled_date"
                              type="datetime-local"
                              value={formData.scheduled_date}
                              onChange={(e) =>
                                setFormData({ ...formData, scheduled_date: e.target.value })
                              }
                            />
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="duration_minutes">Duration (minutes)</Label>
                            <Input
                              id="duration_minutes"
                              type="number"
                              value={formData.duration_minutes}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  duration_minutes: parseInt(e.target.value) || 120,
                                })
                              }
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="grid gap-2">
                            <Label htmlFor="location">Location</Label>
                            <Input
                              id="location"
                              placeholder="Physical location"
                              value={formData.location}
                              onChange={(e) =>
                                setFormData({ ...formData, location: e.target.value })
                              }
                            />
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="meeting_link">Meeting Link (Virtual)</Label>
                            <Input
                              id="meeting_link"
                              type="url"
                              placeholder="https://..."
                              value={formData.meeting_link}
                              onChange={(e) =>
                                setFormData({ ...formData, meeting_link: e.target.value })
                              }
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="grid gap-2">
                            <Label htmlFor="chair_id">Chair</Label>
                            <Select
                              value={formData.chair_id}
                              onValueChange={(value) =>
                                setFormData({ ...formData, chair_id: value })
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select chair" />
                              </SelectTrigger>
                              <SelectContent>
                                {users.map((user) => (
                                  <SelectItem key={user.id} value={user.id}>
                                    {user.first_name} {user.last_name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="secretary_id">Secretary</Label>
                            <Select
                              value={formData.secretary_id}
                              onValueChange={(value) =>
                                setFormData({ ...formData, secretary_id: value })
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select secretary" />
                              </SelectTrigger>
                              <SelectContent>
                                {users.map((user) => (
                                  <SelectItem key={user.id} value={user.id}>
                                    {user.first_name} {user.last_name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div className="grid gap-2">
                          <Label>Committee Members</Label>
                          <Select
                            onValueChange={(value) => {
                              if (!formData.members.includes(value)) {
                                setFormData({
                                  ...formData,
                                  members: [...formData.members, value],
                                })
                              }
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Add member" />
                            </SelectTrigger>
                            <SelectContent>
                              {users
                                .filter((u) => !formData.members.includes(u.id))
                                .map((user) => (
                                  <SelectItem key={user.id} value={user.id}>
                                    {user.first_name} {user.last_name}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                          {formData.members.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-2">
                              {formData.members.map((memberId) => {
                                const member = users.find((u) => u.id === memberId)
                                return (
                                  <Badge
                                    key={memberId}
                                    variant="secondary"
                                    className="cursor-pointer"
                                    onClick={() =>
                                      setFormData({
                                        ...formData,
                                        members: formData.members.filter((id) => id !== memberId),
                                      })
                                    }
                                  >
                                    {member?.first_name} {member?.last_name} ×
                                  </Badge>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                      <DialogFooter>
                        <Button type="submit">Create Committee</Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              ) : committees.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-muted-foreground">No committees found</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4">
                  {committees.map((committee) => (
                    <Card key={committee.id}>
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle>{committee.name}</CardTitle>
                            <CardDescription>
                              {committee.project?.title} • {committee.committee_type}
                            </CardDescription>
                          </div>
                          {getStatusBadge(committee.status)}
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="grid gap-4">
                          {committee.purpose && (
                            <p className="text-sm text-muted-foreground">{committee.purpose}</p>
                          )}
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            {committee.scheduled_date && (
                              <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                <span>
                                  {new Date(committee.scheduled_date).toLocaleString()}
                                </span>
                              </div>
                            )}
                            {committee.location && (
                              <div className="flex items-center gap-2">
                                <MapPin className="h-4 w-4 text-muted-foreground" />
                                <span>{committee.location}</span>
                              </div>
                            )}
                            {committee.meeting_link && (
                              <div className="flex items-center gap-2">
                                <Video className="h-4 w-4 text-muted-foreground" />
                                <a
                                  href={committee.meeting_link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:underline"
                                >
                                  Join Meeting
                                </a>
                              </div>
                            )}
                            <div className="flex items-center gap-2">
                              <Clock className="h-4 w-4 text-muted-foreground" />
                              <span>{committee.duration_minutes} minutes</span>
                            </div>
                          </div>
                          {committee.members && committee.members.length > 0 && (
                            <div>
                              <Label className="mb-2">Members ({committee.members.length})</Label>
                              <div className="flex flex-wrap gap-2">
                                {committee.members.map((member) => (
                                  <Badge key={member.id} variant="outline">
                                    {member.user?.first_name} {member.user?.last_name} (
                                    {member.role})
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedCommittee(committee)
                                setIsMemberDialogOpen(true)
                              }}
                            >
                              <UserPlus className="mr-2 h-4 w-4" />
                              Add Member
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {/* Add Member Dialog */}
              <Dialog open={isMemberDialogOpen} onOpenChange={setIsMemberDialogOpen}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Committee Member</DialogTitle>
                    <DialogDescription>
                      Add a member to {selectedCommittee?.name}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <Select
                      onValueChange={(userId) => {
                        if (selectedCommittee) {
                          handleAddMember(selectedCommittee.id, userId)
                          setIsMemberDialogOpen(false)
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select member" />
                      </SelectTrigger>
                      <SelectContent>
                        {users
                          .filter(
                            (u) =>
                              !selectedCommittee?.members?.some((m) => m.user_id === u.id)
                          )
                          .map((user) => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.first_name} {user.last_name} ({user.email})
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                </DialogContent>
              </Dialog>
            </main>
          </div>
        </div>
      </SidebarProvider>
    </AuthGuard>
  )
}

