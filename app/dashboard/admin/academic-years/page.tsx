/**
 * Academic Year Management Page
 * Admin page for managing academic years and periods
 */

"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Calendar,
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  Loader2,
  ChevronRight,
} from "lucide-react";
import { AdminSidebar } from "@/components/admin-sidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AuthGuard } from "@/components/auth-guard";
import { useToast } from "@/components/ui/use-toast";
import { authenticatedFetch } from "@/lib/fetch-client";

interface AcademicYear {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
  semester_type: string;
  settings: any;
  created_at: string;
  updated_at: string;
  periods?: AcademicPeriod[];
}

interface AcademicPeriod {
  id: string;
  academic_year_id: string;
  name: string;
  period_type: string;
  start_date: string;
  end_date: string;
  registration_start?: string | null;
  registration_end?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export default function AcademicYearsPage() {
  const { toast } = useToast();
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingYear, setSavingYear] = useState(false);
  const [savingPeriod, setSavingPeriod] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isPeriodDialogOpen, setIsPeriodDialogOpen] = useState(false);
  const [selectedYear, setSelectedYear] = useState<AcademicYear | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    start_date: "",
    end_date: "",
    semester_type: "annual",
    is_active: false,
  });
  const [periodFormData, setPeriodFormData] = useState({
    name: "",
    period_type: "semester",
    start_date: "",
    end_date: "",
    registration_start: "",
    registration_end: "",
    is_active: false,
  });

  useEffect(() => {
    fetchAcademicYears();
  }, []);

  const fetchAcademicYears = async () => {
    try {
      setLoading(true);
      const response = await authenticatedFetch("/api/academic-years");
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.error ||
            errorData.message ||
            "Failed to fetch academic years"
        );
      }
      const data = await response.json();
      setAcademicYears(data);
    } catch (error) {
      console.error("Error fetching academic years:", error);
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Failed to load academic years";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchYearWithPeriods = async (yearId: string) => {
    try {
      const response = await authenticatedFetch(
        `/api/academic-years/${yearId}`
      );
      if (!response.ok) throw new Error("Failed to fetch academic year");
      const data = await response.json();
      return data;
    } catch (error) {
      console.error("Error fetching academic year:", error);
      return null;
    }
  };

  const handleCreateYear = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingYear(true);
    try {
      const response = await authenticatedFetch("/api/academic-years", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        let errorMessage = "Failed to create academic year";
        try {
          const errorData = await response.json();
          errorMessage =
            errorData.error ||
            errorData.message ||
            errorData.details ||
            errorMessage;

          // Check for specific error codes
          if (errorData.hint) {
            errorMessage = `${errorMessage}. ${errorData.hint}`;
          }
        } catch (e) {
          // If response is not JSON, try to get text
          try {
            const text = await response.text();
            if (text) errorMessage = text;
          } catch (e2) {
            errorMessage = `HTTP ${response.status}: ${response.statusText}`;
          }
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();

      toast({
        title: "Success",
        description: "Academic year created successfully",
      });
      setIsDialogOpen(false);
      setFormData({
        name: "",
        start_date: "",
        end_date: "",
        semester_type: "annual",
        is_active: false,
      });
      fetchAcademicYears();
    } catch (error: any) {
      console.error("Error creating academic year:", error);
      let errorMessage = "Failed to create academic year";
      
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      // Show error for longer duration if it contains hints or SQL instructions
      const duration = 
        errorMessage.includes("hint") || 
        errorMessage.includes("SQL") || 
        errorMessage.includes("migration") 
          ? 15000 
          : 5000;
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
        duration,
      });
    } finally {
      setSavingYear(false);
    }
  };

  const handleCreatePeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedYear) return;

    setSavingPeriod(true);
    try {
      const response = await authenticatedFetch(
        `/api/academic-years/${selectedYear.id}/periods`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...periodFormData,
            registration_start: periodFormData.registration_start || null,
            registration_end: periodFormData.registration_end || null,
          }),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create period");
      }

      toast({
        title: "Success",
        description: "Academic period created successfully",
      });
      setIsPeriodDialogOpen(false);
      setPeriodFormData({
        name: "",
        period_type: "semester",
        start_date: "",
        end_date: "",
        registration_start: "",
        registration_end: "",
        is_active: false,
      });
      fetchAcademicYears();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create period",
        variant: "destructive",
      });
    } finally {
      setSavingPeriod(false);
    }
  };

  const handleToggleActive = async (yearId: string, currentStatus: boolean) => {
    try {
      const response = await authenticatedFetch(
        `/api/academic-years/${yearId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ is_active: !currentStatus }),
        }
      );

      if (!response.ok) throw new Error("Failed to update academic year");

      toast({
        title: "Success",
        description: `Academic year ${
          !currentStatus ? "activated" : "deactivated"
        }`,
      });
      fetchAcademicYears();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update academic year",
        variant: "destructive",
      });
    }
  };

  const handleViewPeriods = async (year: AcademicYear) => {
    const yearWithPeriods = await fetchYearWithPeriods(year.id);
    if (yearWithPeriods) {
      setSelectedYear({ ...year, periods: yearWithPeriods.periods });
      setIsPeriodDialogOpen(true);
    }
  };

  return (
    <AuthGuard requiredRole="admin">
      <SidebarProvider>
        <div className="flex min-h-screen w-full">
          <AdminSidebar />
          <div className="flex-1 flex flex-col">
            <header className="flex h-16 items-center gap-4 border-b px-6">
              <SidebarTrigger />
              <h1 className="text-2xl font-semibold">
                Academic Year Management
              </h1>
            </header>

            <main className="flex-1 p-6">
              <div className="mb-6 flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-semibold">Academic Years</h2>
                  <p className="text-sm text-muted-foreground">
                    Manage academic years and periods for your university
                  </p>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="mr-2 h-4 w-4" />
                      New Academic Year
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Create Academic Year</DialogTitle>
                      <DialogDescription>
                        Create a new academic year with start and end dates
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateYear}>
                      <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                          <Label htmlFor="name">Name</Label>
                          <Input
                            id="name"
                            placeholder="e.g., 2024/2025"
                            value={formData.name}
                            onChange={(e) =>
                              setFormData({ ...formData, name: e.target.value })
                            }
                            required
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="grid gap-2">
                            <Label htmlFor="start_date">Start Date</Label>
                            <Input
                              id="start_date"
                              type="date"
                              value={formData.start_date}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  start_date: e.target.value,
                                })
                              }
                              required
                            />
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="end_date">End Date</Label>
                            <Input
                              id="end_date"
                              type="date"
                              value={formData.end_date}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  end_date: e.target.value,
                                })
                              }
                              required
                            />
                          </div>
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="semester_type">Semester Type</Label>
                          <Select
                            value={formData.semester_type}
                            onValueChange={(value) =>
                              setFormData({ ...formData, semester_type: value })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="annual">Annual</SelectItem>
                              <SelectItem value="semester">Semester</SelectItem>
                              <SelectItem value="trimester">
                                Trimester
                              </SelectItem>
                              <SelectItem value="quarter">Quarter</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="is_active"
                            checked={formData.is_active}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                is_active: e.target.checked,
                              })
                            }
                            className="h-4 w-4"
                          />
                          <Label htmlFor="is_active">
                            Set as active academic year
                          </Label>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button type="submit" disabled={savingYear}>
                          {savingYear ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Saving...
                            </>
                          ) : (
                            "Create Academic Year"
                          )}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              ) : academicYears.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-muted-foreground">
                      No academic years found
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Start Date</TableHead>
                          <TableHead>End Date</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {academicYears.map((year) => (
                          <TableRow key={year.id}>
                            <TableCell className="font-medium">
                              {year.name}
                            </TableCell>
                            <TableCell>
                              {new Date(year.start_date).toLocaleDateString()}
                            </TableCell>
                            <TableCell>
                              {new Date(year.end_date).toLocaleDateString()}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {year.semester_type}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {year.is_active ? (
                                <Badge className="bg-green-500">
                                  <CheckCircle className="mr-1 h-3 w-3" />
                                  Active
                                </Badge>
                              ) : (
                                <Badge variant="secondary">
                                  <XCircle className="mr-1 h-3 w-3" />
                                  Inactive
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleViewPeriods(year)}
                                >
                                  <ChevronRight className="h-4 w-4 mr-1" />
                                  Periods
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    handleToggleActive(year.id, year.is_active)
                                  }
                                >
                                  {year.is_active ? "Deactivate" : "Activate"}
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}

              {/* Periods Dialog */}
              <Dialog
                open={isPeriodDialogOpen}
                onOpenChange={setIsPeriodDialogOpen}
              >
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>
                      Academic Periods - {selectedYear?.name}
                    </DialogTitle>
                    <DialogDescription>
                      Manage periods (semesters/terms) for this academic year
                    </DialogDescription>
                  </DialogHeader>

                  <Tabs defaultValue="list" className="w-full">
                    <TabsList>
                      <TabsTrigger value="list">Periods</TabsTrigger>
                      <TabsTrigger value="create">Create Period</TabsTrigger>
                    </TabsList>

                    <TabsContent value="list">
                      {selectedYear?.periods &&
                      selectedYear.periods.length > 0 ? (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Name</TableHead>
                              <TableHead>Type</TableHead>
                              <TableHead>Start Date</TableHead>
                              <TableHead>End Date</TableHead>
                              <TableHead>Status</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedYear.periods.map((period) => (
                              <TableRow key={period.id}>
                                <TableCell className="font-medium">
                                  {period.name}
                                </TableCell>
                                <TableCell>
                                  <Badge variant="outline">
                                    {period.period_type}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  {new Date(
                                    period.start_date
                                  ).toLocaleDateString()}
                                </TableCell>
                                <TableCell>
                                  {new Date(
                                    period.end_date
                                  ).toLocaleDateString()}
                                </TableCell>
                                <TableCell>
                                  {period.is_active ? (
                                    <Badge className="bg-green-500">
                                      Active
                                    </Badge>
                                  ) : (
                                    <Badge variant="secondary">Inactive</Badge>
                                  )}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      ) : (
                        <p className="text-center py-8 text-muted-foreground">
                          No periods found. Create one to get started.
                        </p>
                      )}
                    </TabsContent>

                    <TabsContent value="create">
                      <form onSubmit={handleCreatePeriod}>
                        <div className="grid gap-4 py-4">
                          <div className="grid gap-2">
                            <Label htmlFor="period_name">Period Name</Label>
                            <Input
                              id="period_name"
                              placeholder="e.g., Fall 2024"
                              value={periodFormData.name}
                              onChange={(e) =>
                                setPeriodFormData({
                                  ...periodFormData,
                                  name: e.target.value,
                                })
                              }
                              required
                            />
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="period_type">Period Type</Label>
                            <Select
                              value={periodFormData.period_type}
                              onValueChange={(value) =>
                                setPeriodFormData({
                                  ...periodFormData,
                                  period_type: value,
                                })
                              }
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="semester">
                                  Semester
                                </SelectItem>
                                <SelectItem value="trimester">
                                  Trimester
                                </SelectItem>
                                <SelectItem value="quarter">Quarter</SelectItem>
                                <SelectItem value="term">Term</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                              <Label htmlFor="period_start">Start Date</Label>
                              <Input
                                id="period_start"
                                type="date"
                                value={periodFormData.start_date}
                                onChange={(e) =>
                                  setPeriodFormData({
                                    ...periodFormData,
                                    start_date: e.target.value,
                                  })
                                }
                                required
                              />
                            </div>
                            <div className="grid gap-2">
                              <Label htmlFor="period_end">End Date</Label>
                              <Input
                                id="period_end"
                                type="date"
                                value={periodFormData.end_date}
                                onChange={(e) =>
                                  setPeriodFormData({
                                    ...periodFormData,
                                    end_date: e.target.value,
                                  })
                                }
                                required
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                              <Label htmlFor="reg_start">
                                Registration Start (Optional)
                              </Label>
                              <Input
                                id="reg_start"
                                type="date"
                                value={periodFormData.registration_start}
                                onChange={(e) =>
                                  setPeriodFormData({
                                    ...periodFormData,
                                    registration_start: e.target.value,
                                  })
                                }
                              />
                            </div>
                            <div className="grid gap-2">
                              <Label htmlFor="reg_end">
                                Registration End (Optional)
                              </Label>
                              <Input
                                id="reg_end"
                                type="date"
                                value={periodFormData.registration_end}
                                onChange={(e) =>
                                  setPeriodFormData({
                                    ...periodFormData,
                                    registration_end: e.target.value,
                                  })
                                }
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              id="period_active"
                              checked={periodFormData.is_active}
                              onChange={(e) =>
                                setPeriodFormData({
                                  ...periodFormData,
                                  is_active: e.target.checked,
                                })
                              }
                              className="h-4 w-4"
                            />
                            <Label htmlFor="period_active">
                              Set as active period
                            </Label>
                          </div>
                        </div>
                        <DialogFooter>
                          <Button type="submit" disabled={savingPeriod}>
                            {savingPeriod ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Saving...
                              </>
                            ) : (
                              "Create Period"
                            )}
                          </Button>
                        </DialogFooter>
                      </form>
                    </TabsContent>
                  </Tabs>
                </DialogContent>
              </Dialog>
            </main>
          </div>
        </div>
      </SidebarProvider>
    </AuthGuard>
  );
}
