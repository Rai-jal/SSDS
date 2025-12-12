"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Target,
  Plus,
  CheckCircle,
  Clock,
  AlertTriangle,
  Calendar,
  Edit,
  Trash2,
  Loader2,
} from "lucide-react"
import { StudentSidebar } from "@/components/student-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { AuthGuard } from "@/components/auth-guard"
import { useAuth } from "@/contexts/auth-context"
import { useToast } from "@/components/ui/use-toast"

interface Milestone {
  id: string
  project_id: string
  name: string
  description?: string
  due_date?: string
  completed: boolean
  created_at: string
  updated_at?: string
}

export default function StudentMilestones() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(true)
  const [project, setProject] = useState<any>(null)
  const [milestones, setMilestones] = useState<Milestone[]>([])
  
  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [selectedMilestone, setSelectedMilestone] = useState<Milestone | null>(null)
  
  // Form states
  const [milestoneName, setMilestoneName] = useState("")
  const [milestoneDescription, setMilestoneDescription] = useState("")
  const [milestoneDueDate, setMilestoneDueDate] = useState("")
  const [milestoneCompleted, setMilestoneCompleted] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Fetch project and milestones
  const fetchData = async () => {
    setIsLoading(true)
    try {
      // Get project
      const projectsResponse = await fetch("/api/projects")
      if (!projectsResponse.ok) throw new Error("Failed to fetch project")
      const projects = await projectsResponse.json()
      const studentProject = projects.find((p: any) => p.student_id === user?.id) || projects[0]
      
      if (!studentProject) {
        setIsLoading(false)
        return
      }
      
      setProject(studentProject)

      // Fetch milestones
      const milestonesResponse = await fetch(`/api/milestones?projectId=${studentProject.id}`)
      if (!milestonesResponse.ok) throw new Error("Failed to fetch milestones")
      const milestonesData: Milestone[] = await milestonesResponse.json()
      setMilestones(milestonesData)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to fetch milestones"
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (user) {
      fetchData()
    }
  }, [user])

  const resetForm = () => {
    setMilestoneName("")
    setMilestoneDescription("")
    setMilestoneDueDate("")
    setMilestoneCompleted(false)
    setSelectedMilestone(null)
  }

  const handleCreate = async () => {
    if (!milestoneName.trim() || !project) {
      toast({
        title: "Validation Error",
        description: "Milestone name is required",
        variant: "destructive",
      })
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch("/api/milestones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: project.id,
          name: milestoneName.trim(),
          description: milestoneDescription.trim() || undefined,
          due_date: milestoneDueDate || undefined,
          completed: milestoneCompleted,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to create milestone")
      }

      toast({
        title: "Success",
        description: "Milestone created successfully",
      })

      setCreateDialogOpen(false)
      resetForm()
      await fetchData()
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create milestone",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdate = async () => {
    if (!selectedMilestone || !milestoneName.trim()) {
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch("/api/milestones", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          milestoneId: selectedMilestone.id,
          name: milestoneName.trim(),
          description: milestoneDescription.trim() || undefined,
          due_date: milestoneDueDate || undefined,
          completed: milestoneCompleted,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to update milestone")
      }

      toast({
        title: "Success",
        description: "Milestone updated successfully",
      })

      setEditDialogOpen(false)
      resetForm()
      await fetchData()
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update milestone",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!selectedMilestone) return

    try {
      const response = await fetch(`/api/milestones?milestoneId=${selectedMilestone.id}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error("Failed to delete milestone")
      }

      toast({
        title: "Success",
        description: "Milestone deleted successfully",
      })

      setDeleteDialogOpen(false)
      resetForm()
      await fetchData()
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete milestone",
        variant: "destructive",
      })
    }
  }

  const handleToggleComplete = async (milestone: Milestone) => {
    try {
      const response = await fetch("/api/milestones", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          milestoneId: milestone.id,
          completed: !milestone.completed,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to update milestone")
      }

      await fetchData()
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update milestone",
        variant: "destructive",
      })
    }
  }

  const openEditDialog = (milestone: Milestone) => {
    setSelectedMilestone(milestone)
    setMilestoneName(milestone.name)
    setMilestoneDescription(milestone.description || "")
    setMilestoneDueDate(milestone.due_date ? milestone.due_date.split("T")[0] : "")
    setMilestoneCompleted(milestone.completed)
    setEditDialogOpen(true)
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return "No due date"
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  const getDaysUntilDue = (dueDate?: string) => {
    if (!dueDate) return null
    const due = new Date(dueDate)
    const now = new Date()
    const diffTime = due.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
  }

  const upcomingMilestones = milestones
    .filter((m) => !m.completed && m.due_date && new Date(m.due_date) > new Date())
    .sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime())

  const completedMilestones = milestones.filter((m) => m.completed)

  if (!project) {
    return (
      <AuthGuard>
        <SidebarProvider>
          <div className="flex h-screen bg-gradient-to-br from-gray-50 to-green-50">
            <StudentSidebar />
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <Target className="h-20 w-20 text-gray-300 mx-auto mb-6" />
                <h3 className="text-2xl font-semibold text-gray-900 mb-3">No project found</h3>
                <p className="text-lg text-gray-600">You need to have a project assigned to manage milestones.</p>
              </div>
            </div>
          </div>
        </SidebarProvider>
      </AuthGuard>
    )
  }

  return (
    <AuthGuard>
      <SidebarProvider>
        <div className="flex h-screen bg-gradient-to-br from-gray-50 to-green-50">
          <StudentSidebar />

          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Header */}
            <header className="bg-white/80 backdrop-blur-sm border-b border-green-100 px-6 py-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <SidebarTrigger className="-ml-1" />
                  <div>
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">Milestones</h1>
                    <p className="text-lg text-gray-600">Track your project milestones and deadlines</p>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                  <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200">
                        <Plus className="h-5 w-5 mr-2" />
                        Add Milestone
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[600px]">
                      <DialogHeader>
                        <DialogTitle className="text-2xl font-bold text-gray-900">Create New Milestone</DialogTitle>
                        <DialogDescription className="text-lg text-gray-600">
                          Add a new milestone to track your progress
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-6">
                        <div>
                          <Label htmlFor="name" className="text-base font-semibold text-gray-700 mb-3 block">
                            Milestone Name *
                          </Label>
                          <Input
                            id="name"
                            value={milestoneName}
                            onChange={(e) => setMilestoneName(e.target.value)}
                            placeholder="e.g., Literature Review"
                            className="h-12 text-base"
                            disabled={submitting}
                          />
                        </div>
                        <div>
                          <Label htmlFor="description" className="text-base font-semibold text-gray-700 mb-3 block">
                            Description
                          </Label>
                          <Textarea
                            id="description"
                            value={milestoneDescription}
                            onChange={(e) => setMilestoneDescription(e.target.value)}
                            placeholder="Describe what this milestone entails..."
                            rows={3}
                            className="text-base"
                            disabled={submitting}
                          />
                        </div>
                        <div>
                          <Label htmlFor="dueDate" className="text-base font-semibold text-gray-700 mb-3 block">
                            Due Date
                          </Label>
                          <Input
                            id="dueDate"
                            type="date"
                            value={milestoneDueDate}
                            onChange={(e) => setMilestoneDueDate(e.target.value)}
                            className="h-12 text-base"
                            disabled={submitting}
                          />
                        </div>
                        <div className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            id="completed"
                            checked={milestoneCompleted}
                            onChange={(e) => setMilestoneCompleted(e.target.checked)}
                            className="h-4 w-4"
                            disabled={submitting}
                          />
                          <Label htmlFor="completed" className="text-base font-semibold text-gray-700">
                            Mark as completed
                          </Label>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button
                          variant="outline"
                          onClick={() => {
                            setCreateDialogOpen(false)
                            resetForm()
                          }}
                          disabled={submitting}
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={handleCreate}
                          disabled={submitting || !milestoneName.trim()}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          {submitting ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Creating...
                            </>
                          ) : (
                            "Create Milestone"
                          )}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 overflow-auto p-6">
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                </div>
              ) : (
                <div className="space-y-8">
                  {/* Stats */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card className="bg-white border-0 shadow-lg">
                      <CardHeader>
                        <CardTitle className="text-lg font-semibold">Total Milestones</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-3xl font-bold text-green-600">{milestones.length}</div>
                      </CardContent>
                    </Card>
                    <Card className="bg-white border-0 shadow-lg">
                      <CardHeader>
                        <CardTitle className="text-lg font-semibold">Completed</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-3xl font-bold text-green-600">{completedMilestones.length}</div>
                      </CardContent>
                    </Card>
                    <Card className="bg-white border-0 shadow-lg">
                      <CardHeader>
                        <CardTitle className="text-lg font-semibold">Upcoming</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-3xl font-bold text-green-600">{upcomingMilestones.length}</div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Milestones List */}
                  {milestones.length === 0 ? (
                    <Card className="bg-white border-0 shadow-lg">
                      <CardContent className="p-12 text-center">
                        <Target className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-gray-900 mb-2">No milestones yet</h3>
                        <p className="text-gray-600 mb-4">Create your first milestone to track your project progress</p>
                        <Button onClick={() => setCreateDialogOpen(true)} className="bg-green-600 hover:bg-green-700">
                          <Plus className="h-4 w-4 mr-2" />
                          Add Milestone
                        </Button>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="space-y-6">
                      {milestones
                        .sort((a, b) => {
                          // Sort: incomplete with due dates first, then by due date
                          if (a.completed !== b.completed) return a.completed ? 1 : -1
                          if (a.due_date && b.due_date) {
                            return new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
                          }
                          return a.due_date ? -1 : 1
                        })
                        .map((milestone) => {
                          const daysUntil = getDaysUntilDue(milestone.due_date)
                          return (
                            <Card
                              key={milestone.id}
                              className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-200"
                            >
                              <CardContent className="p-6">
                                <div className="flex items-start justify-between">
                                  <div className="flex items-start space-x-4 flex-1">
                                    <div className="flex-shrink-0 mt-1">
                                      {milestone.completed ? (
                                        <CheckCircle className="h-8 w-8 text-green-600" />
                                      ) : (
                                        <Clock className="h-8 w-8 text-yellow-600" />
                                      )}
                                    </div>
                                    <div className="flex-1">
                                      <div className="flex items-center space-x-3 mb-2">
                                        <h3 className="text-xl font-bold text-gray-900">{milestone.name}</h3>
                                        <Badge
                                          variant={milestone.completed ? "default" : "outline"}
                                          className={milestone.completed ? "bg-green-600 text-white" : ""}
                                        >
                                          {milestone.completed ? "Completed" : "In Progress"}
                                        </Badge>
                                      </div>
                                      {milestone.description && (
                                        <p className="text-base text-gray-600 mb-3">{milestone.description}</p>
                                      )}
                                      <div className="flex items-center space-x-6 text-sm text-gray-500">
                                        {milestone.due_date && (
                                          <div className="flex items-center space-x-2">
                                            <Calendar className="h-4 w-4" />
                                            <span>Due: {formatDate(milestone.due_date)}</span>
                                            {daysUntil !== null && !milestone.completed && (
                                              <span className={daysUntil < 0 ? "text-red-600 font-semibold" : daysUntil <= 7 ? "text-yellow-600 font-semibold" : ""}>
                                                ({daysUntil < 0 ? `${Math.abs(daysUntil)} days overdue` : daysUntil === 0 ? "Due today" : `${daysUntil} days left`})
                                              </span>
                                            )}
                                          </div>
                                        )}
                                        {milestone.completed && (
                                          <div className="flex items-center space-x-2 text-green-600">
                                            <CheckCircle className="h-4 w-4" />
                                            <span>Completed</span>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button variant="ghost" size="sm">
                                        <MoreHorizontal className="h-4 w-4" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      <DropdownMenuItem onClick={() => handleToggleComplete(milestone)}>
                                        {milestone.completed ? (
                                          <>
                                            <Clock className="h-4 w-4 mr-2" />
                                            Mark as Incomplete
                                          </>
                                        ) : (
                                          <>
                                            <CheckCircle className="h-4 w-4 mr-2" />
                                            Mark as Completed
                                          </>
                                        )}
                                      </DropdownMenuItem>
                                      <DropdownMenuItem onClick={() => openEditDialog(milestone)}>
                                        <Edit className="h-4 w-4 mr-2" />
                                        Edit
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        onClick={() => {
                                          setSelectedMilestone(milestone)
                                          setDeleteDialogOpen(true)
                                        }}
                                        className="text-red-600"
                                      >
                                        <Trash2 className="h-4 w-4 mr-2" />
                                        Delete
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </div>
                              </CardContent>
                            </Card>
                          )
                        })}
                    </div>
                  )}
                </div>
              )}
            </main>
          </div>
        </div>

        {/* Edit Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold text-gray-900">Edit Milestone</DialogTitle>
              <DialogDescription className="text-lg text-gray-600">Update milestone details</DialogDescription>
            </DialogHeader>
            <div className="space-y-6">
              <div>
                <Label htmlFor="edit-name" className="text-base font-semibold text-gray-700 mb-3 block">
                  Milestone Name *
                </Label>
                <Input
                  id="edit-name"
                  value={milestoneName}
                  onChange={(e) => setMilestoneName(e.target.value)}
                  className="h-12 text-base"
                  disabled={submitting}
                />
              </div>
              <div>
                <Label htmlFor="edit-description" className="text-base font-semibold text-gray-700 mb-3 block">
                  Description
                </Label>
                <Textarea
                  id="edit-description"
                  value={milestoneDescription}
                  onChange={(e) => setMilestoneDescription(e.target.value)}
                  rows={3}
                  className="text-base"
                  disabled={submitting}
                />
              </div>
              <div>
                <Label htmlFor="edit-dueDate" className="text-base font-semibold text-gray-700 mb-3 block">
                  Due Date
                </Label>
                <Input
                  id="edit-dueDate"
                  type="date"
                  value={milestoneDueDate}
                  onChange={(e) => setMilestoneDueDate(e.target.value)}
                  className="h-12 text-base"
                  disabled={submitting}
                />
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="edit-completed"
                  checked={milestoneCompleted}
                  onChange={(e) => setMilestoneCompleted(e.target.checked)}
                  className="h-4 w-4"
                  disabled={submitting}
                />
                <Label htmlFor="edit-completed" className="text-base font-semibold text-gray-700">
                  Mark as completed
                </Label>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setEditDialogOpen(false)
                  resetForm()
                }}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                onClick={handleUpdate}
                disabled={submitting || !milestoneName.trim()}
                className="bg-green-600 hover:bg-green-700"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Update Milestone"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete "{selectedMilestone?.name}". This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SidebarProvider>
    </AuthGuard>
  )
}

