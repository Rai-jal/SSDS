import type { Metadata } from "next"
import { ForgotPasswordForm } from "./forgot-password-form"

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Reset your password for A+ Creation account",
}

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />
}
