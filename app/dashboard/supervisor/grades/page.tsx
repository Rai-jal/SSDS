/**
 * Grading System Page
 * Supervisor/Admin page for managing grades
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Award,
  Plus,
  CheckCircle,
  XCircle,
  Loader2,
  Eye,
  TrendingUp,
} from "lucide-react"
import { SupervisorSidebar } from "@/components/supervisor-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { AuthGuard } from "@/components/auth-guard"
import { useToast } from "@/components/ui/use-toast"
import { fetchWithCsrf } from "@/lib/csrf-client"

interface Grade {
  id: string
  project_id: string
  submission_id?: string | null
  committee_id?: string | null
  grading_criteria_id: string
  score: number
  max_score: number
  percentage: number
  letter_grade?: string | null
  feedback?: string | null
  is_final: boolean
  is_published: boolean
  created_at: string
  grading_criteria?: {
    id: string
    name: string
    criteria_type: string
    max_score: number
  }
  project?: {
    id: string
    title: string
    student?: {
      first_name: string
      last_name: string
    }
  }
}

interface GradingCriteria {
  id: string
  name: string
  description?: string
  criteria_type: string
  max_score: number
  passing_score: number
  weight: number
  rubric_items?: any[]
}

interface Project {
  id: string
  title: string
  student?: {
    first_name: string
    last_name: string
  }
}

interface ProjectGrade {
  project_id: string
  final_percentage: number
  letter_grade: string
  grade_breakdown: any[]
  is_published: boolean
}

export default function GradesPage() {
  const { toast } = useToast()
  const [grades, setGrades] = useState<Grade[]>([])
  const [projectGrades, setProjectGrades] = useState<ProjectGrade[]>([])
  const [gradingCriteria, setGradingCriteria] = useState<GradingCriteria[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [formData, setFormData] = useState({
    project_id: "",
    grading_criteria_id: "",
    submission_id: "",
    committee_id: "",
    score: "",
    max_score: "",
    letter_grade: "",
    feedback: "",
    is_final: false,
    is_published: false,
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [gradesRes, criteriaRes, projectsRes] = await Promise.all([
        fetchWithCsrf("/api/grades"),
        fetchWithCsrf("/api/grading-criteria"),
        fetchWithCsrf("/api/projects"),
      ])

      if (gradesRes.ok) {
        const gradesData = await gradesRes.json()
        setGrades(gradesData)
      }

      if (criteriaRes.ok) {
        const criteriaData = await criteriaRes.json()
        setGradingCriteria(criteriaData)
      }

      if (projectsRes.ok) {
        const projectsData = await projectsRes.json()
        setProjects(projectsData)

        // Fetch project grades
        const projectGradesPromises = projectsData.map(async (project: Project) => {
          const res = await fetchWithCsrf(`/api/projects/${project.id}/grades`)
          if (res.ok) {
            return await res.json()
          }
          return null
        })

        const projectGradesData = await Promise.all(projectGradesPromises)
        setProjectGrades(projectGradesData.filter((pg: any) => pg !== null))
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

  const handleCreateGrade = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const response = await fetchWithCsrf("/api/grades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          score: parseFloat(formData.score),
          max_score: parseFloat(formData.max_score),
          submission_id: formData.submission_id || null,
          committee_id: formData.committee_id || null,
          letter_grade: formData.letter_grade || null,
          feedback: formData.feedback || null,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || "Failed to create grade")
      }

      toast({
        title: "Success",
        description: "Grade created successfully",
      })
      setIsDialogOpen(false)
      setFormData({
        project_id: "",
        grading_criteria_id: "",
        submission_id: "",
        committee_id: "",
        score: "",
        max_score: "",
        letter_grade: "",
        feedback: "",
        is_final: false,
        is_published: false,
      })
      fetchData()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create grade",
        variant: "destructive",
      })
    }
  }

  const getLetterGradeColor = (grade: string) => {
    if (grade?.startsWith("A")) return "bg-green-500"
    if (grade?.startsWith("B")) return "bg-blue-500"
    if (grade?.startsWith("C")) return "bg-yellow-500"
    if (grade?.startsWith("D")) return "bg-orange-500"
    return "bg-red-500"
  }

  return (
    <AuthGuard requiredRole={["supervisor", "admin"]}>
      <SidebarProvider>
        <div className="flex min-h-screen w-full">
          <SupervisorSidebar />
          <div className="flex-1 flex flex-col">
            <header className="flex h-16 items-center gap-4 border-b px-6">
              <SidebarTrigger />
              <h1 className="text-2xl font-semibold">Grading System</h1>
            </header>

            <main className="flex-1 p-6">
              <div className="mb-6 flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-semibold">Grades</h2>
                  <p className="text-sm text-muted-foreground">
                    Manage grades and evaluations for student projects
                  </p>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="mr-2 h-4 w-4" />
                      New Grade
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Create Grade</DialogTitle>
                      <DialogDescription>
                        Create a new grade for a project submission or committee evaluation
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateGrade}>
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
                          <Label htmlFor="grading_criteria_id">Grading Criteria</Label>
                          <Select
                            value={formData.grading_criteria_id}
                            onValueChange={(value) => {
                              const criteria = gradingCriteria.find((c) => c.id === value)
                              setFormData({
                                ...formData,
                                grading_criteria_id: value,
                                max_score: criteria?.max_score.toString() || "",
                              })
                            }}
                            required
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select criteria" />
                            </SelectTrigger>
                            <SelectContent>
                              {gradingCriteria.map((criteria) => (
                                <SelectItem key={criteria.id} value={criteria.id}>
                                  {criteria.name} (Max: {criteria.max_score})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="grid gap-2">
                            <Label htmlFor="score">Score</Label>
                            <Input
                              id="score"
                              type="number"
                              step="0.01"
                              min="0"
                              value={formData.score}
                              onChange={(e) =>
                                setFormData({ ...formData, score: e.target.value })
                              }
                              required
                            />
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="max_score">Max Score</Label>
                            <Input
                              id="max_score"
                              type="number"
                              step="0.01"
                              min="0"
                              value={formData.max_score}
                              onChange={(e) =>
                                setFormData({ ...formData, max_score: e.target.value })
                              }
                              required
                            />
                          </div>
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="letter_grade">Letter Grade (Optional)</Label>
                          <Input
                            id="letter_grade"
                            placeholder="e.g., A+, B, Pass"
                            value={formData.letter_grade}
                            onChange={(e) =>
                              setFormData({ ...formData, letter_grade: e.target.value })
                            }
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="feedback">Feedback</Label>
                          <Textarea
                            id="feedback"
                            placeholder="Provide feedback on the submission"
                            value={formData.feedback}
                            onChange={(e) =>
                              setFormData({ ...formData, feedback: e.target.value })
                            }
                            rows={4}
                          />
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              id="is_final"
                              checked={formData.is_final}
                              onChange={(e) =>
                                setFormData({ ...formData, is_final: e.target.checked })
                              }
                              className="h-4 w-4"
                            />
                            <Label htmlFor="is_final">Final Grade</Label>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              id="is_published"
                              checked={formData.is_published}
                              onChange={(e) =>
                                setFormData({ ...formData, is_published: e.target.checked })
                              }
                              className="h-4 w-4"
                            />
                            <Label htmlFor="is_published">Publish to Student</Label>
                          </div>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button type="submit">Create Grade</Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              <Tabs defaultValue="grades" className="w-full">
                <TabsList>
                  <TabsTrigger value="grades">Individual Grades</TabsTrigger>
                  <TabsTrigger value="project-grades">Project Final Grades</TabsTrigger>
                </TabsList>

                <TabsContent value="grades">
                  {loading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-8 w-8 animate-spin" />
                    </div>
                  ) : grades.length === 0 ? (
                    <Card>
                      <CardContent className="py-12 text-center">
                        <Award className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                        <p className="text-muted-foreground">No grades found</p>
                      </CardContent>
                    </Card>
                  ) : (
                    <Card>
                      <CardContent className="p-0">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Project</TableHead>
                              <TableHead>Criteria</TableHead>
                              <TableHead>Score</TableHead>
                              <TableHead>Percentage</TableHead>
                              <TableHead>Grade</TableHead>
                              <TableHead>Status</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {grades.map((grade) => (
                              <TableRow key={grade.id}>
                                <TableCell className="font-medium">
                                  {grade.project?.title || "Unknown"}
                                </TableCell>
                                <TableCell>
                                  {grade.grading_criteria?.name || "Unknown"}
                                </TableCell>
                                <TableCell>
                                  {grade.score} / {grade.max_score}
                                </TableCell>
                                <TableCell>
                                  <Badge variant="outline">
                                    {grade.percentage.toFixed(1)}%
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  {grade.letter_grade && (
                                    <Badge
                                      className={getLetterGradeColor(grade.letter_grade)}
                                    >
                                      {grade.letter_grade}
                                    </Badge>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <div className="flex gap-2">
                                    {grade.is_final && (
                                      <Badge variant="default">Final</Badge>
                                    )}
                                    {grade.is_published ? (
                                      <Badge className="bg-green-500">
                                        <CheckCircle className="mr-1 h-3 w-3" />
                                        Published
                                      </Badge>
                                    ) : (
                                      <Badge variant="secondary">
                                        <XCircle className="mr-1 h-3 w-3" />
                                        Draft
                                      </Badge>
                                    )}
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>

                <TabsContent value="project-grades">
                  {loading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-8 w-8 animate-spin" />
                    </div>
                  ) : projectGrades.length === 0 ? (
                    <Card>
                      <CardContent className="py-12 text-center">
                        <TrendingUp className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                        <p className="text-muted-foreground">No project final grades calculated</p>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="grid gap-4">
                      {projectGrades.map((projectGrade) => {
                        const project = projects.find((p) => p.id === projectGrade.project_id)
                        return (
                          <Card key={projectGrade.project_id}>
                            <CardHeader>
                              <div className="flex justify-between items-start">
                                <div>
                                  <CardTitle>{project?.title || "Unknown Project"}</CardTitle>
                                  <CardDescription>
                                    Final Grade Calculation
                                  </CardDescription>
                                </div>
                                <div className="text-right">
                                  <div className="text-3xl font-bold">
                                    {projectGrade.final_percentage.toFixed(1)}%
                                  </div>
                                  <Badge
                                    className={`${getLetterGradeColor(projectGrade.letter_grade)} text-white`}
                                  >
                                    {projectGrade.letter_grade}
                                  </Badge>
                                </div>
                              </div>
                            </CardHeader>
                            <CardContent>
                              {projectGrade.grade_breakdown && projectGrade.grade_breakdown.length > 0 && (
                                <div>
                                  <Label className="mb-2">Grade Breakdown</Label>
                                  <div className="grid gap-2">
                                    {projectGrade.grade_breakdown.map((breakdown: any, index: number) => (
                                      <div
                                        key={index}
                                        className="flex justify-between items-center p-2 bg-muted rounded"
                                      >
                                        <span className="text-sm">
                                          Component {index + 1}
                                        </span>
                                        <div className="flex gap-2">
                                          <span className="text-sm">
                                            {breakdown.score} / {breakdown.max_score}
                                          </span>
                                          <Badge variant="outline">
                                            {breakdown.percentage.toFixed(1)}%
                                          </Badge>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        )
                      })}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </main>
          </div>
        </div>
      </SidebarProvider>
    </AuthGuard>
  )
}

