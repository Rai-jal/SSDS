"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import {
  GraduationCap,
  Eye,
  EyeOff,
  User,
  Mail,
  Lock,
  Building,
  Users,
  BookOpen,
  BadgeIcon as IdCard,
  CheckCircle,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [currentStep, setCurrentStep] = useState(1)
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    university: "",
    role: "",
    department: "",
    studentId: "",
    agreeToTerms: false,
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const { signUp } = useAuth()
  const router = useRouter()

  const steps = [
    { id: 1, title: "Personal Info", icon: User },
    { id: 2, title: "Academic Details", icon: BookOpen },
    { id: 3, title: "Account Setup", icon: Lock },
  ]

  const handleNext = () => {
    if (currentStep < 3) setCurrentStep(currentStep + 1)
  }

  const handlePrev = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match")
      setLoading(false)
      return
    }

    try {
      console.log("Registration form data:", formData)

      // Call the API route directly
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          password: formData.password,
          role: formData.role,
          department: formData.department,
          studentId: formData.studentId,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        console.log("Registration successful:", data)
        router.push("/auth/login?message=Registration successful! Please sign in.")
      } else {
        console.error("Registration failed:", data)
        setError(data.message || "Registration failed")
      }
    } catch (err) {
      console.error("Registration error:", err)
      setError("An unexpected error occurred")
    } finally {
      setLoading(false)
    }
  }

  const isStepValid = (step: number) => {
    switch (step) {
      case 1:
        return formData.firstName && formData.lastName && formData.email
      case 2:
        return formData.university && formData.role && formData.department
      case 3:
        return formData.password && formData.confirmPassword && formData.agreeToTerms
      default:
        return false
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="p-3 bg-white border border-green-200 ring-2 ring-green-500 rounded-xl">
              <GraduationCap className="h-8 w-8 text-green-600" />
            </div>
            <span className="text-3xl font-bold text-green-700">
              A+ Creation
            </span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Join Our Academic Community</h1>
          <p className="text-gray-600">Create your account to access the modern dissertation supervision platform</p>
        </div>

        {/* Progress Steps */}
        <div className="flex justify-center mb-8">
          <div className="flex items-center space-x-4">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                      currentStep >= step.id
                        ? "bg-white border-green-400 ring-2 ring-green-500 text-green-700"
                        : "border-green-100 text-gray-400 bg-white"
                    }`}
                  >
                    {currentStep > step.id ? <CheckCircle className="h-6 w-6 text-green-500" /> : <step.icon className="h-6 w-6" />}
                  </div>
                  <span
                    className={`text-sm mt-2 ${currentStep >= step.id ? "text-green-700 font-medium" : "text-gray-400"}`}
                  >
                    {step.title}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`w-16 h-0.5 mx-4 transition-all duration-300 ${
                      currentStep > step.id ? "bg-green-500" : "bg-green-100"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Main Card */}
        <Card className="bg-white border border-green-200 ring-2 ring-green-500 shadow-sm">
          <CardHeader className="text-center pb-6">
            <CardTitle className="text-xl text-gray-900">Step {currentStep} of 3</CardTitle>
            <CardDescription className="text-gray-600">
              {currentStep === 1 && "Let's start with your personal information"}
              {currentStep === 2 && "Tell us about your academic background"}
              {currentStep === 3 && "Set up your account credentials"}
            </CardDescription>
          </CardHeader>

          <CardContent>
            {error && (
              <Alert className="mb-6 bg-red-50 border-red-200" variant="destructive">
                <AlertDescription className="text-red-700">{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Step 1: Personal Information */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="firstName" className="text-gray-700 font-medium flex items-center gap-2">
                        <User className="h-4 w-4" />
                        First Name
                      </Label>
                      <Input
                        id="firstName"
                        placeholder="Enter your first name"
                        value={formData.firstName}
                        onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                        required
                        className="h-12 bg-white border-gray-200 focus:border-green-500 focus:ring-green-500"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName" className="text-gray-700 font-medium flex items-center gap-2">
                        <User className="h-4 w-4" />
                        Last Name
                      </Label>
                      <Input
                        id="lastName"
                        placeholder="Enter your last name"
                        value={formData.lastName}
                        onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                        required
                        className="h-12 bg-white border-gray-200 focus:border-green-500 focus:ring-green-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-gray-700 font-medium flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      Email Address
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="Enter your institutional email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                      className="h-12 bg-white border-gray-200 focus:border-green-500 focus:ring-green-500"
                    />
                    <p className="text-sm text-gray-500">Use your official university email address</p>
                  </div>
                </div>
              )}

              {/* Step 2: Academic Details */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="university" className="text-gray-700 font-medium flex items-center gap-2">
                        <Building className="h-4 w-4" />
                        University
                      </Label>
                      <Select
                        value={formData.university}
                        onValueChange={(value) => setFormData({ ...formData, university: value })}
                      >
                        <SelectTrigger className="h-12 bg-white border-gray-200 focus:border-green-500">
                          <SelectValue placeholder="Select your university" />
                        </SelectTrigger>
                        <SelectContent className="bg-white border-gray-200">
                          <SelectItem value="central-university">Central University</SelectItem>
                          <SelectItem value="usl">University of Sierra Leone (USL)</SelectItem>
                          <SelectItem value="fourah-bay-college">Fourah Bay College</SelectItem>
                          <SelectItem value="njala-university">Njala University</SelectItem>
                          <SelectItem value="milton-margai">Milton Margai Technical University</SelectItem>
                          <SelectItem value="ernest-bai-koroma">
                            Ernest Bai Koroma University of Science and Technology
                          </SelectItem>
                          <SelectItem value="university-of-makeni">University of Makeni (UNIMAK)</SelectItem>
                          <SelectItem value="limkokwing">Limkokwing University of Creative Technology</SelectItem>
                          <SelectItem value="ipam">Institute of Public Administration and Management (IPAM)</SelectItem>
                          <SelectItem value="comahs">
                            College of Medicine and Allied Health Sciences (COMAHS)
                          </SelectItem>
                          <SelectItem value="eastern-polytechnic">Eastern Polytechnic</SelectItem>
                          <SelectItem value="sierra-leone-grammar-school">Sierra Leone Grammar School</SelectItem>
                          <SelectItem value="freetown-teachers-college">Freetown Teachers College</SelectItem>
                          <SelectItem value="magburaka-government-technical-institute">
                            Magburaka Government Technical Institute
                          </SelectItem>
                          <SelectItem value="bonthe-teachers-college">Bonthe Teachers College</SelectItem>
                          <SelectItem value="port-loko-teachers-college">Port Loko Teachers College</SelectItem>
                          <SelectItem value="american-university-sierra-leone">
                            American University of Sierra Leone
                          </SelectItem>
                          <SelectItem value="university-of-sierra-leone-bo">
                            University of Sierra Leone - Bo Campus
                          </SelectItem>
                          <SelectItem value="sierra-leone-maritime-administration">
                            Sierra Leone Maritime Administration
                          </SelectItem>
                          <SelectItem value="freetown-secondary-school-for-girls">
                            Freetown Secondary School for Girls
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="role">Role</Label>
                      <Select
                        value={formData.role}
                        onValueChange={(value) => setFormData({ ...formData, role: value })}
                        disabled={loading}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select your role" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="student">Student</SelectItem>
                          <SelectItem value="supervisor">Supervisor</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="department" className="text-gray-700 font-medium flex items-center gap-2">
                        <BookOpen className="h-4 w-4" />
                        Department
                      </Label>
                      <Input
                        id="department"
                        placeholder="e.g., Computer Science"
                        value={formData.department}
                        onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                        required
                        className="h-12 bg-white border-gray-200 focus:border-green-500 focus:ring-green-500"
                      />
                    </div>

                    {formData.role === "student" && (
                      <div className="space-y-2">
                        <Label htmlFor="studentId" className="text-gray-700 font-medium flex items-center gap-2">
                          <IdCard className="h-4 w-4" />
                          Student ID
                        </Label>
                        <Input
                          id="studentId"
                          placeholder="Enter your student ID"
                          value={formData.studentId}
                          onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                          required
                          className="h-12 bg-white border-gray-200 focus:border-green-500 focus:ring-green-500"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Step 3: Account Setup */}
              {currentStep === 3 && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="password" className="text-gray-700 font-medium flex items-center gap-2">
                        <Lock className="h-4 w-4" />
                        Password
                      </Label>
                      <div className="relative">
                        <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Create a strong password"
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          required
                          className="h-12 bg-white border-gray-200 focus:border-green-500 focus:ring-green-500 pr-12"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-12 px-3 hover:bg-gray-100"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword" className="text-gray-700 font-medium flex items-center gap-2">
                        <Lock className="h-4 w-4" />
                        Confirm Password
                      </Label>
                      <div className="relative">
                        <Input
                          id="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="Confirm your password"
                          value={formData.confirmPassword}
                          onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                          required
                          className="h-12 bg-white border-gray-200 focus:border-green-500 focus:ring-green-500 pr-12"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-12 px-3 hover:bg-gray-100"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        >
                          {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-2">Password Requirements:</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li className="flex items-center gap-2">
                        <CheckCircle
                          className={`h-4 w-4 ${formData.password.length >= 8 ? "text-green-500" : "text-gray-400"}`}
                        />
                        At least 8 characters long
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle
                          className={`h-4 w-4 ${/[A-Z]/.test(formData.password) ? "text-green-500" : "text-gray-400"}`}
                        />
                        Contains uppercase letter
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle
                          className={`h-4 w-4 ${/[0-9]/.test(formData.password) ? "text-green-500" : "text-gray-400"}`}
                        />
                        Contains number
                      </li>
                    </ul>
                  </div>

                  <div className="flex items-start space-x-3 p-4 bg-green-50 rounded-lg">
                    <Checkbox
                      id="terms"
                      checked={formData.agreeToTerms}
                      onCheckedChange={(checked) => setFormData({ ...formData, agreeToTerms: checked as boolean })}
                      className="mt-1"
                    />
                    <Label htmlFor="terms" className="text-sm text-gray-700 leading-relaxed">
                      I agree to the{" "}
                      <Link href="/terms" className="text-green-600 hover:underline font-medium">
                        Terms of Service
                      </Link>{" "}
                      and{" "}
                      <Link href="/privacy" className="text-green-600 hover:underline font-medium">
                        Privacy Policy
                      </Link>
                      . I understand that my data will be used to provide academic supervision services.
                    </Label>
                  </div>
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex justify-between pt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePrev}
                  disabled={currentStep === 1}
                  className="px-6"
                >
                  Previous
                </Button>

                {currentStep < 3 ? (
                  <Button
                    type="button"
                    onClick={handleNext}
                    disabled={!isStepValid(currentStep)}
                    className="px-6 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
                  >
                    Next Step
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    disabled={!formData.agreeToTerms || loading}
                    className="px-6 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creating Account...
                      </>
                    ) : (
                      "Create Account"
                    )}
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-gray-600">
            Already have an account?{" "}
            <Link href="/auth/login" className="text-green-600 hover:underline font-medium">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
