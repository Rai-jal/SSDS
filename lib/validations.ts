import { z } from "zod"

export const signUpSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters"),
  lastName: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
  role: z.enum(["student", "supervisor"], {
    required_error: "Please select a role",
  }),
  studentId: z.string().optional(),
  department: z.string().min(2, "Department must be at least 2 characters"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
}).refine((data) => {
  if (data.role === "student" && !data.studentId) {
    return false
  }
  return true
}, {
  message: "Student ID is required for students",
  path: ["studentId"],
})

export type SignUpFormData = z.infer<typeof signUpSchema>

// Forgot Password Schema
export const forgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
})

export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>

// Update Password Schema
export const updatePasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  })

export type UpdatePasswordFormData = z.infer<typeof updatePasswordSchema>

// Admin User Management Schemas
export const adminCreateUserSchema = z
  .object({
    email: z.string().email("Please enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
    firstName: z.string().min(2, "First name must be at least 2 characters"),
    lastName: z.string().min(2, "Last name must be at least 2 characters"),
    role: z.enum(["admin", "supervisor", "student", "department_head"], {
      required_error: "Please select a role",
    }),
    department: z.string().min(2, "Department must be at least 2 characters").optional(),
    studentId: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  })
  .refine((data) => {
    if (data.role === "student" && !data.studentId) {
      return false
    }
    return true
  }, {
    message: "Student ID is required for students",
    path: ["studentId"],
  })
  .refine((data) => {
    if (data.role === "department_head" && !data.department) {
      return false
    }
    return true
  }, {
    message: "Department is required for department head users",
    path: ["department"],
  })

export type AdminCreateUserFormData = z.infer<typeof adminCreateUserSchema>

export const adminUpdateUserSchema = z.object({
  email: z.string().email("Please enter a valid email address").optional(),
  firstName: z.string().min(2, "First name must be at least 2 characters").optional(),
  lastName: z.string().min(2, "Last name must be at least 2 characters").optional(),
  role: z.enum(["admin", "supervisor", "student", "department_head"]).optional(),
  department: z.string().min(2, "Department must be at least 2 characters").optional(),
  studentId: z.string().optional(),
  is_active: z.boolean().optional(),
})

export type AdminUpdateUserFormData = z.infer<typeof adminUpdateUserSchema> 