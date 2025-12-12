"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Target,
  Plus,
  CheckCircle,
  Clock,
  AlertTriangle,
  Calendar,
  Edit,
  Trash2,
  Flag,
  TrendingUp,
  Award,
} from "lucide-react"
import { StudentSidebar } from "@/components/student-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"

export default function StudentMilestones() {
  const [selectedMilestone, setSelectedMilestone] = useState<number | null>(null)

  const milestones = [
    {
      id: 1,
      title: "Literature Review",
      description: "Comprehensive review of existing research in machine learning healthcare applications",
      status: "completed",
      progress: 100,
      dueDate: "2024-02-15",
      completedDate: "2024-02-10",
      priority: "high",
      category: "Research",
      tasks: [
        { id: 1, title: "Identify key databases", completed: true },
        { id: 2, title: "Search and collect papers", completed: true },
        { id: 3, title: "Analyze and synthesize findings", completed: true },
        { id: 4, title: "Write literature review chapter", completed: true },
      ],
    },
    {
      id: 2,
      title: "Research Proposal",
      description: "Detailed proposal outlining research objectives, methodology, and expected outcomes",
      status: "completed",
      progress: 100,
      dueDate: "2024-03-01",
      completedDate: "2024-02-28",
      priority: "high",
      category: "Planning",
      tasks: [
        { id: 1, title: "Define research questions", completed: true },
        { id: 2, title: "Design methodology", completed: true },
        { id: 3, title: "Create timeline", completed: true },
        { id: 4, title: "Submit proposal", completed: true },
      ],
    },
    {
      id: 3,
      title: "Ethics Approval",
      description: "Obtain ethics committee approval for data collection involving patient data",
      status: "completed",
      progress: 100,
      dueDate: "2024-03-15",
      completedDate: "2024-03-12",
      priority: "high",
      category: "Compliance",
      tasks: [
        { id: 1, title: "Prepare ethics application", completed: true },
        { id: 2, title: "Submit to ethics committee", completed: true },
        { id: 3, title: "Address committee feedback", completed: true },
        { id: 4, title: "Receive approval", completed: true },
      ],
    },
    {
      id: 4,
      title: "Methodology Chapter",
      description: "Detailed description of research methods, data collection, and analysis procedures",
      status: "in-progress",
      progress: 75,
      dueDate: "2024-04-15",
      completedDate: null,
      priority: "high",
      category: "Writing",
      tasks: [
        { id: 1, title: "Research design section", completed: true },
        { id: 2, title: "Data collection procedures", completed: true },
        { id: 3, title: "Analysis methods", completed: true },
        { id: 4, title: "Validation techniques", completed: false },
        { id: 5, title: "Final review and editing", completed: false },
      ],
    },
    {
      id: 5,
      title: "Data Collection Phase 1",
      description: "Collect initial dataset from hospital partners for model training",
      status: "in-progress",
      progress: 40,
      dueDate: "2024-06-01",
      completedDate: null,
      priority: "medium",
      category: "Research",
      tasks: [
        { id: 1, title: "Set up data collection protocols", completed: true },
        { id: 2, title: "Train research assistants", completed: true },
        { id: 3, title: "Begin data collection", completed: false },
        { id: 4, title: "Quality assurance checks", completed: false },
        { id: 5, title: "Data preprocessing", completed: false },
      ],
    },
    {
      id: 6,
      title: "Model Development",
      description: "Develop and train machine learning models using collected data",
      status: "pending",
      progress: 0,
      dueDate: "2024-08-15",
      completedDate: null,
      priority: "high",
      category: "Development",
      tasks: [
        { id: 1, title: "Feature engineering", completed: false },
        { id: 2, title: "Model selection", completed: false },
        { id: 3, title: "Training and validation", completed: false },
        { id: 4, title: "Performance evaluation", completed: false },
      ],
    },
    {
      id: 7,
      title: "Results Analysis",
      description: "Analyze model results and prepare findings for dissertation",
      status: "pending",
      progress: 0,
      dueDate: "2024-10-01",
      completedDate: null,
      priority: "medium",
      category: "Analysis",
      tasks: [
        { id: 1, title: "Statistical analysis", completed: false },
        { id: 2, title: "Results interpretation", completed: false },
        { id: 3, title: "Comparison with existing work", completed: false },
        { id: 4, title: "Discussion preparation", completed: false },
      ],
    },
  ]

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-6 w-6 text-green-600" />
      case "in-progress":
        return <Clock className="h-6 w-6 text-blue-600" />
      case "pending":
        return <AlertTriangle className="h-6 w-6 text-gray-400" />
      default:
        return <Target className="h-6 w-6 text-gray-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "default"
      case "in-progress":
        return "secondary"
      case "pending":
        return "outline"
      default:
        return "outline"
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "destructive"
      case "medium":
        return "secondary"
      case "low":
        return "outline"
      default:
        return "outline"
    }
  }

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "Research":
        return "bg-blue-100 text-blue-800"
      case "Writing":
        return "bg-green-100 text-green-800"
      case "Planning":
        return "bg-purple-100 text-purple-800"
      case "Compliance":
        return "bg-yellow-100 text-yellow-800"
      case "Development":
        return "bg-red-100 text-red-800"
      case "Analysis":
        return "bg-indigo-100 text-indigo-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const completedMilestones = milestones.filter((m) => m.status === "completed").length
  const totalMilestones = milestones.length
  const overallProgress = Math.round((completedMilestones / totalMilestones) * 100)

  return (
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
                  <p className="text-lg text-gray-600">Track your dissertation progress and key objectives</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200">
                      <Plus className="h-5 w-5 mr-2" />
                      Add Milestone
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle className="text-2xl font-bold text-gray-900">Create New Milestone</DialogTitle>
                      <DialogDescription className="text-lg text-gray-600">
                        Add a new milestone to track your progress
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-6">
                      <div>
                        <Label htmlFor="title" className="text-base font-semibold text-gray-700">
                          Milestone Title
                        </Label>
                        <Input id="title" placeholder="Enter milestone title" className="mt-2 h-12 text-base" />
                      </div>
                      <div>
                        <Label htmlFor="description" className="text-base font-semibold text-gray-700">
                          Description
                        </Label>
                        <Textarea
                          id="description"
                          placeholder="Describe this milestone..."
                          rows={3}
                          className="mt-2 text-base"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="category" className="text-base font-semibold text-gray-700">
                            Category
                          </Label>
                          <Select>
                            <SelectTrigger className="mt-2 h-12 text-base">
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="research">Research</SelectItem>
                              <SelectItem value="writing">Writing</SelectItem>
                              <SelectItem value="planning">Planning</SelectItem>
                              <SelectItem value="compliance">Compliance</SelectItem>
                              <SelectItem value="development">Development</SelectItem>
                              <SelectItem value="analysis">Analysis</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label htmlFor="priority" className="text-base font-semibold text-gray-700">
                            Priority
                          </Label>
                          <Select>
                            <SelectTrigger className="mt-2 h-12 text-base">
                              <SelectValue placeholder="Select priority" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="high">High</SelectItem>
                              <SelectItem value="medium">Medium</SelectItem>
                              <SelectItem value="low">Low</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="dueDate" className="text-base font-semibold text-gray-700">
                          Due Date
                        </Label>
                        <Input id="dueDate" type="date" className="mt-2 h-12 text-base" />
                      </div>
                      <Button className="w-full bg-green-600 hover:bg-green-700 py-3 text-base font-semibold">
                        Create Milestone
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-auto p-6">
            {/* Overview Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-semibold text-gray-700">Overall Progress</p>
                      <p className="text-3xl font-bold text-gray-900">{overallProgress}%</p>
                    </div>
                    <div className="p-3 bg-green-100 rounded-full">
                      <TrendingUp className="h-8 w-8 text-green-600" />
                    </div>
                  </div>
                  <Progress value={overallProgress} className="mt-4 h-3" />
                </CardContent>
              </Card>

              <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-semibold text-gray-700">Completed</p>
                      <p className="text-3xl font-bold text-gray-900">{completedMilestones}</p>
                    </div>
                    <div className="p-3 bg-green-100 rounded-full">
                      <CheckCircle className="h-8 w-8 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-semibold text-gray-700">In Progress</p>
                      <p className="text-3xl font-bold text-gray-900">
                        {milestones.filter((m) => m.status === "in-progress").length}
                      </p>
                    </div>
                    <div className="p-3 bg-blue-100 rounded-full">
                      <Clock className="h-8 w-8 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-semibold text-gray-700">Pending</p>
                      <p className="text-3xl font-bold text-gray-900">
                        {milestones.filter((m) => m.status === "pending").length}
                      </p>
                    </div>
                    <div className="p-3 bg-gray-100 rounded-full">
                      <AlertTriangle className="h-8 w-8 text-gray-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Tabs defaultValue="all" className="space-y-8">
              <TabsList className="grid w-full grid-cols-4 bg-white/80 backdrop-blur-sm border-green-100 shadow-lg">
                <TabsTrigger
                  value="all"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                >
                  All Milestones
                </TabsTrigger>
                <TabsTrigger
                  value="completed"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                >
                  Completed
                </TabsTrigger>
                <TabsTrigger
                  value="in-progress"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                >
                  In Progress
                </TabsTrigger>
                <TabsTrigger
                  value="pending"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                >
                  Pending
                </TabsTrigger>
              </TabsList>

              <TabsContent value="all" className="space-y-6">
                {milestones.map((milestone) => (
                  <Card
                    key={milestone.id}
                    className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200"
                  >
                    <CardContent className="p-8">
                      <div className="flex items-start justify-between mb-6">
                        <div className="flex items-start space-x-6">
                          <div className="flex-shrink-0 mt-1">{getStatusIcon(milestone.status)}</div>
                          <div className="flex-1">
                            <div className="flex items-center space-x-4 mb-3">
                              <h3 className="text-2xl font-bold text-gray-900">{milestone.title}</h3>
                              <Badge className={getCategoryColor(milestone.category)}>{milestone.category}</Badge>
                              <Badge variant={getPriorityColor(milestone.priority)} className="text-base font-semibold">
                                {milestone.priority}
                              </Badge>
                            </div>
                            <p className="text-lg text-gray-600 mb-4">{milestone.description}</p>
                            <div className="flex items-center space-x-8 text-base text-gray-500">
                              <div className="flex items-center space-x-2">
                                <Calendar className="h-5 w-5" />
                                <span>Due: {milestone.dueDate}</span>
                              </div>
                              {milestone.completedDate && (
                                <div className="flex items-center space-x-2">
                                  <CheckCircle className="h-5 w-5" />
                                  <span>Completed: {milestone.completedDate}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-3">
                          <Badge
                            variant={getStatusColor(milestone.status)}
                            className={`px-4 py-2 text-base font-semibold ${
                              milestone.status === "completed" ? "bg-green-600 hover:bg-green-700" : ""
                            }`}
                          >
                            {milestone.status}
                          </Badge>
                          <Button variant="outline" size="sm" className="hover:bg-green-50 hover:border-green-200">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="outline" size="sm" className="hover:bg-red-50 hover:border-red-200">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="mb-6">
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-base font-semibold text-gray-700">Progress</span>
                          <span className="text-base text-gray-600">{milestone.progress}%</span>
                        </div>
                        <Progress value={milestone.progress} className="h-3" />
                      </div>

                      {/* Tasks */}
                      <div>
                        <h4 className="font-semibold text-lg text-gray-900 mb-4">
                          Tasks ({milestone.tasks.filter((t) => t.completed).length}/{milestone.tasks.length})
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {milestone.tasks.map((task) => (
                            <div key={task.id} className="flex items-center space-x-3">
                              <input type="checkbox" checked={task.completed} className="rounded" readOnly />
                              <span
                                className={`text-base ${
                                  task.completed ? "line-through text-gray-500" : "text-gray-700"
                                }`}
                              >
                                {task.title}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              <TabsContent value="completed" className="space-y-6">
                {milestones
                  .filter((m) => m.status === "completed")
                  .map((milestone) => (
                    <Card
                      key={milestone.id}
                      className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200"
                    >
                      <CardContent className="p-8">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-6">
                            <CheckCircle className="h-8 w-8 text-green-600" />
                            <div>
                              <h3 className="font-bold text-xl text-gray-900">{milestone.title}</h3>
                              <p className="text-base text-gray-600">Completed on {milestone.completedDate}</p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            <div className="p-3 bg-yellow-100 rounded-full">
                              <Award className="h-6 w-6 text-yellow-500" />
                            </div>
                            <Badge className="bg-green-600 hover:bg-green-700 px-4 py-2 text-base font-semibold">
                              Completed
                            </Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
              </TabsContent>

              <TabsContent value="in-progress" className="space-y-6">
                {milestones
                  .filter((m) => m.status === "in-progress")
                  .map((milestone) => (
                    <Card
                      key={milestone.id}
                      className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200"
                    >
                      <CardContent className="p-8">
                        <div className="flex items-start justify-between mb-6">
                          <div className="flex items-start space-x-6">
                            <Clock className="h-8 w-8 text-blue-600 mt-1" />
                            <div>
                              <h3 className="font-bold text-xl text-gray-900">{milestone.title}</h3>
                              <p className="text-lg text-gray-600 mb-3">{milestone.description}</p>
                              <p className="text-base text-gray-500">Due: {milestone.dueDate}</p>
                            </div>
                          </div>
                          <Badge variant="secondary" className="px-4 py-2 text-base font-semibold">
                            In Progress
                          </Badge>
                        </div>
                        <div className="mb-4">
                          <div className="flex justify-between items-center mb-3">
                            <span className="text-base font-semibold text-gray-700">Progress</span>
                            <span className="text-base text-gray-600">{milestone.progress}%</span>
                          </div>
                          <Progress value={milestone.progress} className="h-3" />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
              </TabsContent>

              <TabsContent value="pending" className="space-y-6">
                {milestones
                  .filter((m) => m.status === "pending")
                  .map((milestone) => (
                    <Card
                      key={milestone.id}
                      className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200"
                    >
                      <CardContent className="p-8">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start space-x-6">
                            <AlertTriangle className="h-8 w-8 text-gray-400 mt-1" />
                            <div>
                              <h3 className="font-bold text-xl text-gray-900">{milestone.title}</h3>
                              <p className="text-lg text-gray-600 mb-3">{milestone.description}</p>
                              <p className="text-base text-gray-500">Due: {milestone.dueDate}</p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            <Badge variant="outline" className="px-4 py-2 text-base font-semibold">
                              Pending
                            </Badge>
                            <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white">
                              <Flag className="h-4 w-4 mr-2" />
                              Start
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
              </TabsContent>
            </Tabs>
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
}
