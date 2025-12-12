"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DashboardLayout,
  DashboardHeader,
  DashboardMain,
} from "@/components/dashboard/dashboard-layout";
import { AdminSidebar } from "@/components/admin-sidebar";
import { StandardCard } from "@/components/dashboard/standard-card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Search, Plus, Pencil, ShieldCheck, UserX } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { authenticatedFetch } from "@/lib/fetch-client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

type UserRole = "admin" | "department_head" | "supervisor" | "student";

interface UserRow {
  id: string;
  first_name?: string | null;
  last_name?: string | null;
  email: string;
  role: UserRole;
  department?: string | null;
  student_id?: string | null;
  is_active?: boolean | null;
  created_at?: string | null;
}

const roleOptions: { label: string; value: "all" | UserRole }[] = [
  { label: "All roles", value: "all" },
  { label: "Administrators", value: "admin" },
  { label: "Department Heads", value: "department_head" },
  { label: "Supervisors", value: "supervisor" },
  { label: "Students", value: "student" },
];

export default function AdminUsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");
  const [isSaving, setIsSaving] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    role: "student" as UserRole,
    department: "",
    studentId: "",
    is_active: true,
  });

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const response = await authenticatedFetch("/api/admin/users");
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload?.error || payload?.message || "Failed to load users");
      }
      const rows: UserRow[] = await response.json();
      setUsers(rows || []);
    } catch (error) {
      toast({
        title: "User directory",
        description:
          error instanceof Error ? error.message : "Unable to load users",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    if (editingUser) {
      setForm({
        firstName: editingUser.first_name ?? "",
        lastName: editingUser.last_name ?? "",
        email: editingUser.email,
        password: "",
        role: editingUser.role,
        department: editingUser.department ?? "",
        studentId: editingUser.student_id ?? "",
        is_active: editingUser.is_active !== false,
      });
      setDialogOpen(true);
    } else {
      setForm({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        role: "student",
        department: "",
        studentId: "",
        is_active: true,
      });
    }
  }, [editingUser]);

  const handleNew = () => {
    setEditingUser(null);
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload: any = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        role: form.role,
        department: form.department.trim() || undefined,
        studentId: form.studentId.trim() || undefined,
      };

      if (!editingUser) {
        payload.password = form.password;
        if (!payload.password || payload.password.length < 8) {
          throw new Error("Password must be at least 8 characters");
        }
        const res = await authenticatedFetch("/api/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || err.message || "Failed to create user");
        }
        toast({ title: "User created", description: payload.email });
      } else {
        const updatePayload: any = {
          userId: editingUser.id,
          role: payload.role,
          department: payload.department,
          studentId: payload.studentId,
          firstName: payload.firstName,
          lastName: payload.lastName,
          is_active: form.is_active,
        };
        const res = await authenticatedFetch("/api/admin/users", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatePayload),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || err.message || "Failed to update user");
        }
        toast({ title: "User updated", description: payload.email });
      }
      setDialogOpen(false);
      setEditingUser(null);
      await loadUsers();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Save failed",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeactivate = async (user: UserRow) => {
    setIsSaving(true);
    try {
      const res = await authenticatedFetch(
        `/api/admin/users?userId=${user.id}`,
        {
          method: "DELETE",
        }
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || err.message || "Failed to deactivate");
      }
      toast({ title: "User deactivated", description: user.email });
      await loadUsers();
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Deactivate failed",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesRole =
        roleFilter === "all" ? true : user.role === roleFilter;
      const lowerSearch = search.trim().toLowerCase();
      const matchesSearch =
        !lowerSearch ||
        `${user.first_name ?? ""} ${user.last_name ?? ""}`
          .toLowerCase()
          .includes(lowerSearch) ||
        user.email.toLowerCase().includes(lowerSearch) ||
        user.student_id?.toLowerCase().includes(lowerSearch);
      return matchesRole && matchesSearch;
    });
  }, [users, roleFilter, search]);

  return (
    <DashboardLayout sidebar={AdminSidebar} requiredRole="admin">
      <DashboardHeader
        title="User Directory"
        description="Centralized view of every role and department"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={loadUsers} disabled={isLoading}>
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
              New User
            </Button>
          </div>
        }
      />

      <DashboardMain>
        <StandardCard title="Filters" className="bg-white/80">
          <div className="flex flex-col gap-4 lg:flex-row">
            <div className="flex-1">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, email, or student ID"
                  className="pl-10"
                />
              </div>
            </div>
            <Select
              value={roleFilter}
              onValueChange={(value) => setRoleFilter(value as any)}
            >
              <SelectTrigger className="w-full lg:w-64">
                <SelectValue placeholder="Filter role" />
              </SelectTrigger>
              <SelectContent>
                {roleOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </StandardCard>

        <StandardCard title="All users">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
              No users match your filters.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Department / Program</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-semibold text-gray-900">
                      {user.first_name} {user.last_name}
                      {user.student_id && (
                        <div className="text-xs text-gray-500">
                          ID: {user.student_id}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{user.role}</Badge>
                    </TableCell>
                    <TableCell>{user.department || "Not set"}</TableCell>
                    <TableCell>
                      <Badge variant={user.is_active === false ? "destructive" : "secondary"}>
                        {user.is_active === false ? "Inactive" : "Active"}
                      </Badge>
                      <div className="mt-2 flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingUser(user)}
                        >
                          <Pencil className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                        {user.is_active !== false && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-600 hover:text-red-700"
                            disabled={isSaving}
                            onClick={() => handleDeactivate(user)}
                          >
                            <UserX className="h-4 w-4 mr-1" />
                            Deactivate
                          </Button>
                        )}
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
            <DialogTitle>{editingUser ? "Edit User" : "New User"}</DialogTitle>
            <DialogDescription>
              {editingUser
                ? "Update role, department or activation."
                : "Create a new user account."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="firstName">First name</Label>
                <Input
                  id="firstName"
                  value={form.firstName}
                  onChange={(e) =>
                    setForm({ ...form, firstName: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="lastName">Last name</Label>
                <Input
                  id="lastName"
                  value={form.lastName}
                  onChange={(e) =>
                    setForm({ ...form, lastName: e.target.value })
                  }
                  required
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
                disabled={!!editingUser}
              />
            </div>
            {!editingUser && (
              <div className="space-y-1">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  required
                  placeholder="Minimum 8 characters"
                />
              </div>
            )}
            <div className="space-y-1">
              <Label htmlFor="role">Role</Label>
              <Select
                value={form.role}
                onValueChange={(value) =>
                  setForm({ ...form, role: value as UserRole })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="department_head">Department Head</SelectItem>
                  <SelectItem value="supervisor">Supervisor</SelectItem>
                  <SelectItem value="student">Student</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="department">Department/Program</Label>
              <Input
                id="department"
                value={form.department}
                onChange={(e) =>
                  setForm({ ...form, department: e.target.value })
                }
                placeholder="Required for department heads"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="studentId">Student ID (if student)</Label>
              <Input
                id="studentId"
                value={form.studentId}
                onChange={(e) =>
                  setForm({ ...form, studentId: e.target.value })
                }
                placeholder="Optional unless student"
              />
            </div>
            {editingUser && (
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={form.is_active}
                  onChange={(e) =>
                    setForm({ ...form, is_active: e.target.checked })
                  }
                  className="h-4 w-4"
                />
                <Label htmlFor="is_active">Active</Label>
              </div>
            )}
            <DialogFooter className="justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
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
    </DashboardLayout>
  );
}


