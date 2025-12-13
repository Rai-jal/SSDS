"use client";

import { useEffect, useState } from "react";
import {
  DashboardLayout,
  DashboardHeader,
  DashboardMain,
} from "@/components/dashboard/dashboard-layout";
import { AdminSidebar } from "@/components/admin-sidebar";
import { StandardCard } from "@/components/dashboard/standard-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { authenticatedFetch } from "@/lib/fetch-client";
import { Loader2, Plus, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

// Utility function to generate ID from name
function generateIdFromName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "") // Remove special characters
    .replace(/\s+/g, "-") // Replace spaces with hyphens
    .replace(/-+/g, "-") // Remove multiple hyphens
    .substring(0, 50); // Limit length
}
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface DepartmentRow {
  id: string;
  name: string;
  code?: string | null;
  description?: string | null;
  created_at?: string | null;
  head?: {
    id: string;
    first_name?: string | null;
    last_name?: string | null;
    email?: string | null;
  } | null;
}

interface ProgrammeRow {
  id: string;
  name: string;
  code?: string | null;
  description?: string | null;
  department_id: string;
}

export default function AdminDepartmentsPage() {
  const { toast } = useToast();
  const [departments, setDepartments] = useState<DepartmentRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [editing, setEditing] = useState<DepartmentRow | null>(null);
  const [programmes, setProgrammes] = useState<ProgrammeRow[]>([]);
  const [programmeDialogOpen, setProgrammeDialogOpen] = useState(false);
  const [editingProgramme, setEditingProgramme] = useState<ProgrammeRow | null>(
    null
  );
  const [expandedDeptIds, setExpandedDeptIds] = useState<Set<string>>(new Set());
  const [programmeForm, setProgrammeForm] = useState({
    name: "",
    code: "",
    description: "",
    department_id: "",
  });
  const [form, setForm] = useState({
    name: "",
    code: "",
    description: "",
    head_email: "",
  });

  const loadDepartments = async () => {
    setIsLoading(true);
    try {
      const response = await authenticatedFetch("/api/admin/departments");
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(
          payload?.error ||
            payload?.message ||
            "Unable to load departments list"
        );
      }
      const rows = await response.json();
      setDepartments(rows || []);
    } catch (error) {
      toast({
        title: "Departments",
        description:
          error instanceof Error ? error.message : "Failed to load departments",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadProgrammes = async () => {
    try {
      const response = await authenticatedFetch("/api/admin/programmes");
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(
          payload?.error ||
            payload?.message ||
            "Unable to load programmes list"
        );
      }
      const rows = await response.json();
      setProgrammes(rows || []);
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to load programmes",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    loadDepartments();
    loadProgrammes();
  }, []);

  useEffect(() => {
    if (editing) {
      setForm({
        name: editing.name || "",
        code: editing.code || "",
        description: editing.description || "",
        head_email: editing.head?.email || "",
      });
      setDialogOpen(true);
    } else {
      setForm({
        name: "",
        code: "",
        description: "",
        head_email: "",
      });
    }
  }, [editing]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        code: form.code.trim() || null,
        description: form.description.trim() || null,
        head_email: form.head_email.trim() || null,
      };

      const method = editing ? "PATCH" : "POST";
      const generatedId = !editing ? generateIdFromName(form.name) : undefined;
      const body = editing 
        ? { ...payload, id: editing.id } 
        : { ...payload, id: generatedId };

      const res = await authenticatedFetch("/api/admin/departments", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || err.message || "Save failed");
      }

      toast({
        title: "Saved",
        description: editing
          ? "Department updated successfully"
          : "Department created successfully",
      });
      setDialogOpen(false);
      setEditing(null);
      await loadDepartments();
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to save department",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleProgrammeSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload: any = {
        name: programmeForm.name.trim(),
        code: programmeForm.code.trim() || null,
        description: programmeForm.description.trim() || null,
        department_id: programmeForm.department_id,
      };

      if (!payload.department_id) {
        throw new Error("Department is required");
      }

      const method = editingProgramme ? "PATCH" : "POST";
      const generatedId = !editingProgramme 
        ? `${programmeForm.department_id}-${generateIdFromName(programmeForm.name)}`
        : undefined;
      const body = editingProgramme
        ? { ...payload, id: editingProgramme.id }
        : { ...payload, id: generatedId };

      const res = await authenticatedFetch("/api/admin/programmes", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || err.message || "Save failed");
      }

      toast({
        title: "Programme saved",
        description: payload.name,
      });
      setProgrammeDialogOpen(false);
      setEditingProgramme(null);
      await loadProgrammes();
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to save programme",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editing) return;
    setIsDeletingId(editing.id);
    try {
      const res = await authenticatedFetch("/api/admin/departments", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editing.id }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || err.message || "Delete failed");
      }
      toast({
        title: "Deleted",
        description: "Department removed successfully",
      });
      setDeleteConfirmOpen(false);
      setEditing(null);
      await loadDepartments();
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to delete department",
        variant: "destructive",
      });
    } finally {
      setIsDeletingId(null);
    }
  };

  const handleProgrammeDelete = async (prog: ProgrammeRow) => {
    setIsDeletingId(prog.id);
    try {
      const res = await authenticatedFetch("/api/admin/programmes", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: prog.id }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || err.message || "Delete failed");
      }
      toast({
        title: "Deleted",
        description: "Programme removed successfully",
      });
      await loadProgrammes();
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to delete programme",
        variant: "destructive",
      });
    } finally {
      setIsDeletingId(null);
    }
  };

  const handleNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  return (
    <DashboardLayout sidebar={AdminSidebar} requiredRole="admin">
      <DashboardHeader
        title="Departments & Programs"
        description="Overview of all departments, programme codes, and heads"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={loadDepartments} disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Refreshing...
                </>
              ) : (
                "Refresh"
              )}
            </Button>
            <Button onClick={handleNew} className="bg-primary text-primary-foreground">
              <Plus className="mr-2 h-4 w-4" />
              New Department
            </Button>
          </div>
        }
      />

      <DashboardMain>
        <StandardCard title="Department Directory">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : departments.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
              No departments have been created yet.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Department</TableHead>
                  <TableHead>Programme Code</TableHead>
                  <TableHead>Programme Description</TableHead>
                  <TableHead>Department Head</TableHead>
                  <TableHead>Programmes</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {departments.map((dept) => (
                  <TableRow key={dept.id}>
                    <TableCell className="font-semibold text-gray-900">
                      {dept.name}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {dept.code || "Not set"}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-md text-sm text-gray-600">
                      {dept.description || "No programme description"}
                    </TableCell>
                    <TableCell className="text-sm text-gray-700">
                      {dept.head ? (
                        <>
                          {dept.head.first_name} {dept.head.last_name}
                          <div className="text-xs text-gray-500">
                            {dept.head.email}
                          </div>
                        </>
                      ) : (
                        <span className="text-gray-400">
                          Head not assigned
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-gray-700">
                      <div className="space-y-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setExpandedDeptIds((prev) => {
                              const next = new Set(prev);
                              next.has(dept.id)
                                ? next.delete(dept.id)
                                : next.add(dept.id);
                              return next;
                            });
                          }}
                        >
                          {expandedDeptIds.has(dept.id) ? "Hide" : "View"} programmes (
                          {
                            programmes.filter((p) => p.department_id === dept.id)
                              .length
                          }
                          )
                        </Button>
                        {expandedDeptIds.has(dept.id) && (
                          <div className="rounded-lg border border-border bg-card p-3 space-y-2">
                            {programmes
                              .filter((p) => p.department_id === dept.id)
                              .map((p) => (
                                <div
                                  key={p.id}
                                  className="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2 text-xs"
                                >
                                  <div>
                                    <div className="font-semibold">
                                      {p.code || p.name}
                                    </div>
                                    {p.description ? (
                                      <div className="text-muted-foreground">
                                        {p.description}
                                      </div>
                                    ) : null}
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7"
                                      onClick={() => {
                                        setEditingProgramme(p);
                                        setProgrammeForm({
                                          name: p.name || "",
                                          code: p.code || "",
                                          description: p.description || "",
                                          department_id: p.department_id,
                                        });
                                        setProgrammeDialogOpen(true);
                                      }}
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7 text-red-600 hover:text-red-700"
                                      onClick={() => handleProgrammeDelete(p)}
                                      disabled={isDeletingId === p.id}
                                    >
                                      {isDeletingId === p.id ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      ) : (
                                        <Trash2 className="h-3.5 w-3.5" />
                                      )}
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            <Button
                              variant="outline"
                              size="sm"
                              className="w-full"
                              onClick={() => {
                                setEditingProgramme(null);
                                setProgrammeForm({
                                  name: "",
                                  code: "",
                                  description: "",
                                  department_id: dept.id,
                                });
                                setProgrammeDialogOpen(true);
                              }}
                            >
                              <Plus className="h-4 w-4 mr-1" />
                              Add programme
                            </Button>
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditing(dept)}
                        >
                          <Pencil className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:text-red-700"
                          onClick={() => {
                            setEditing(dept);
                            setDeleteConfirmOpen(true);
                          }}
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </StandardCard>
      </DashboardMain>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Department" : "New Department"}
            </DialogTitle>
            <DialogDescription>
              {editing
                ? "Update department details and head assignment."
                : "Create a new department/programme entry."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="code">Programme/Dept Code</Label>
              <Input
                id="code"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="e.g., CSC, ENG"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Short description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="head_email">Head (email, optional)</Label>
              <Input
                id="head_email"
                value={form.head_email}
                onChange={(e) =>
                  setForm({ ...form, head_email: e.target.value })
                }
                placeholder="head@example.edu"
              />
            </div>
            <DialogFooter className="justify-between">
              {editing && (
                <Button
                  type="button"
                  variant="ghost"
                  className="text-red-600 hover:text-red-700"
                  onClick={() => setDeleteConfirmOpen(true)}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </Button>
              )}
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setDialogOpen(false);
                    setEditing(null);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save"
                  )}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={programmeDialogOpen} onOpenChange={setProgrammeDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingProgramme ? "Edit Programme" : "New Programme"}
            </DialogTitle>
            <DialogDescription>
              Link programmes/courses to departments.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleProgrammeSave} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="prog_name">Name</Label>
              <Input
                id="prog_name"
                value={programmeForm.name}
                onChange={(e) =>
                  setProgrammeForm({ ...programmeForm, name: e.target.value })
                }
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="prog_code">Code</Label>
              <Input
                id="prog_code"
                value={programmeForm.code}
                onChange={(e) =>
                  setProgrammeForm({ ...programmeForm, code: e.target.value })
                }
                placeholder="e.g., BSC-CS"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="prog_desc">Description</Label>
              <Input
                id="prog_desc"
                value={programmeForm.description}
                onChange={(e) =>
                  setProgrammeForm({
                    ...programmeForm,
                    description: e.target.value,
                  })
                }
                placeholder="Short description"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="prog_dept">Department</Label>
              <select
                id="prog_dept"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={programmeForm.department_id}
                onChange={(e) =>
                  setProgrammeForm({
                    ...programmeForm,
                    department_id: e.target.value,
                  })
                }
                required
              >
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <DialogFooter className="justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setProgrammeDialogOpen(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete department</DialogTitle>
            <DialogDescription>
              This action cannot be undone. Proceed?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setDeleteConfirmOpen(false)}
              disabled={isDeletingId !== null}
            >
              Cancel
            </Button>
            <Button
              className="bg-red-600 text-white hover:bg-red-700"
              onClick={handleDelete}
              disabled={isDeletingId !== null}
            >
              {isDeletingId ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}


