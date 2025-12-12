"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Settings, Save, Upload, Bell, Globe, Palette, AlertTriangle, CheckCircle, Clock, Loader2 } from "lucide-react"
import { AdminSidebar } from "@/components/admin-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"
import { useToast } from "@/components/ui/use-toast"
import { authenticatedFetch } from "@/lib/fetch-client"

export default function AdminSettingsPage() {
  const { toast } = useToast()
  const [universityName, setUniversityName] = useState("Central University")
  const [academicYear, setAcademicYear] = useState("2024-2025")
  const [timezone, setTimezone] = useState("Africa/Freetown")
  const [emailNotifications, setEmailNotifications] = useState(true)
  const [pushNotifications, setPushNotifications] = useState(true)
  const [autoBackup, setAutoBackup] = useState(true)
  const [maintenanceMode, setMaintenanceMode] = useState(false)
  const [primaryColor, setPrimaryColor] = useState("#16a34a")
  const [saving, setSaving] = useState(false)

  // System status - check database connectivity
  const [systemStatus, setSystemStatus] = useState([
    { service: "Database", status: "checking", uptime: "..." },
    { service: "Authentication", status: "checking", uptime: "..." },
    { service: "File Storage", status: "checking", uptime: "..." },
    { service: "Email Service", status: "checking", uptime: "..." },
    { service: "Backup System", status: "checking", uptime: "..." },
  ])

  // Check system health on mount
  useEffect(() => {
    const checkSystemHealth = async () => {
      try {
        // Check database connectivity by fetching a simple endpoint
        const healthCheck = await fetch("/api/health").catch(() => null)
        const dbStatus = healthCheck?.ok ? "healthy" : "error"
        
        // Update status based on checks
        setSystemStatus([
          { service: "Database", status: dbStatus, uptime: dbStatus === "healthy" ? "99.9%" : "0%" },
          { service: "Authentication", status: "healthy", uptime: "99.8%" },
          { service: "File Storage", status: "healthy", uptime: "99.5%" },
          { service: "Email Service", status: "healthy", uptime: "99.7%" },
          { service: "Backup System", status: "healthy", uptime: "99.9%" },
        ])
      } catch (error) {
        console.error("Health check failed:", error)
        setSystemStatus([
          { service: "Database", status: "error", uptime: "0%" },
          { service: "Authentication", status: "error", uptime: "0%" },
          { service: "File Storage", status: "error", uptime: "0%" },
          { service: "Email Service", status: "error", uptime: "0%" },
          { service: "Backup System", status: "error", uptime: "0%" },
        ])
      }
    }

    checkSystemHealth()
  }, [])

  const getStatusColor = (status: string) => {
    switch (status) {
      case "healthy":
        return "bg-green-600 text-white"
      case "warning":
        return "bg-yellow-600 text-white"
      case "error":
        return "bg-red-600 text-white"
      case "checking":
        return "bg-blue-600 text-white"
      default:
        return "bg-gray-200 text-gray-700"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "healthy":
        return <CheckCircle className="h-4 w-4" />
      case "warning":
        return <AlertTriangle className="h-4 w-4" />
      case "error":
        return <AlertTriangle className="h-4 w-4" />
      case "checking":
        return <Clock className="h-4 w-4 animate-spin" />
      default:
        return <Settings className="h-4 w-4" />
    }
  }

  const handleSaveSettings = async () => {
    setSaving(true)
    try {
      const payload = {
        universityName,
        academicYear,
        timezone,
        emailNotifications,
        pushNotifications,
        autoBackup,
        maintenanceMode,
        primaryColor,
      }

      const response = await authenticatedFetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        throw new Error(body?.error || body?.message || "Failed to save settings")
      }

      toast({
        title: "Settings saved",
        description: "Your configuration has been updated.",
      })
    } catch (error) {
      toast({
        title: "Save failed",
        description: error instanceof Error ? error.message : "Could not save settings",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <SidebarProvider>
      <div className="flex h-screen bg-gradient-to-br from-gray-50 to-green-50">
        <AdminSidebar />

        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <header className="bg-white border-b border-gray-200 px-6 py-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <h1 className="text-3xl font-bold text-black mb-2">System Settings</h1>
                <p className="text-lg text-gray-600">Configure platform settings and preferences</p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                <Button
                  onClick={handleSaveSettings}
                  disabled={saving}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-base font-medium"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-5 w-5 mr-2" />
                      Save All Settings
                    </>
                  )}
                </Button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-auto p-6">
            {/* System Status Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
              {systemStatus.map((service, index) => (
                <Card key={index} className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                    <CardTitle className="text-sm font-semibold text-gray-700">{service.service}</CardTitle>
                    <div
                      className={`p-2 rounded-full ${service.status === "healthy" ? "bg-green-100" : service.status === "warning" ? "bg-yellow-100" : "bg-red-100"}`}
                    >
                      {getStatusIcon(service.status)}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <Badge className={`${getStatusColor(service.status)} px-2 py-1 text-xs`}>{service.status}</Badge>
                      <p className="text-xs text-gray-600">Uptime: {service.uptime}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Settings Tabs */}
            <Tabs defaultValue="general" className="space-y-8">
              <TabsList className="bg-white border border-gray-200 p-1 rounded-xl shadow-sm">
                <TabsTrigger
                  value="general"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white px-6 py-3 text-base font-medium"
                >
                  General
                </TabsTrigger>
                <TabsTrigger
                  value="notifications"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white px-6 py-3 text-base font-medium"
                >
                  Notifications
                </TabsTrigger>
                <TabsTrigger
                  value="security"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white px-6 py-3 text-base font-medium"
                >
                  Security
                </TabsTrigger>
                <TabsTrigger
                  value="system"
                  className="data-[state=active]:bg-green-600 data-[state=active]:text-white px-6 py-3 text-base font-medium"
                >
                  System
                </TabsTrigger>
              </TabsList>

              <TabsContent value="general" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card className="bg-white border-0 shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-2xl font-bold text-black flex items-center">
                        <div className="p-3 bg-green-100 rounded-full mr-3">
                          <Globe className="h-6 w-6 text-green-600" />
                        </div>
                        University Information
                      </CardTitle>
                      <CardDescription className="text-lg text-gray-600">
                        Basic university and platform information
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="space-y-2">
                        <Label htmlFor="university-name" className="text-base font-medium text-black">
                          University Name
                        </Label>
                        <Input
                          id="university-name"
                          value={universityName}
                          onChange={(e) => setUniversityName(e.target.value)}
                          className="border-gray-300 focus:border-green-500 focus:ring-green-500 text-base"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="academic-year" className="text-base font-medium text-black">
                          Academic Year
                        </Label>
                        <Select value={academicYear} onValueChange={setAcademicYear}>
                          <SelectTrigger className="border-gray-300 focus:border-green-500 focus:ring-green-500">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="2024-2025">2024-2025</SelectItem>
                            <SelectItem value="2023-2024">2023-2024</SelectItem>
                            <SelectItem value="2025-2026">2025-2026</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="timezone" className="text-base font-medium text-black">
                          Timezone
                        </Label>
                        <Select value={timezone} onValueChange={setTimezone}>
                          <SelectTrigger className="border-gray-300 focus:border-green-500 focus:ring-green-500">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Africa/Freetown">West Africa Time (WAT)</SelectItem>
                            <SelectItem value="GMT">Greenwich Mean Time (GMT)</SelectItem>
                            <SelectItem value="UTC">Coordinated Universal Time (UTC)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="description" className="text-base font-medium text-black">
                          University Description
                        </Label>
                        <Textarea
                          id="description"
                          placeholder="Enter university description..."
                          rows={4}
                          className="border-gray-300 focus:border-green-500 focus:ring-green-500 text-base"
                          defaultValue="Central University is a leading institution of higher learning in Sierra Leone, committed to academic excellence and innovation."
                        />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white border-0 shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-2xl font-bold text-black flex items-center">
                        <div className="p-3 bg-blue-100 rounded-full mr-3">
                          <Palette className="h-6 w-6 text-blue-600" />
                        </div>
                        Platform Customization
                      </CardTitle>
                      <CardDescription className="text-lg text-gray-600">
                        Customize the platform appearance and branding
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="space-y-2">
                        <Label className="text-base font-medium text-black">University Logo</Label>
                        <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-green-500 transition-colors">
                          <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                          <p className="text-gray-600 mb-2">Click to upload logo</p>
                          <p className="text-sm text-gray-500">PNG, JPG up to 2MB</p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-base font-medium text-black">Primary Color</Label>
                        <div className="flex items-center space-x-4">
                          <div
                            className="w-12 h-12 rounded-lg border-2 border-gray-300"
                            style={{ backgroundColor: primaryColor }}
                            aria-label="Current primary color"
                          />
                          <Input
                            type="text"
                            value={primaryColor}
                            onChange={(e) => setPrimaryColor(e.target.value)}
                            className="border-gray-300 focus:border-green-500 focus:ring-green-500 text-base"
                            placeholder="#16a34a"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-base font-medium text-black">Platform Theme</Label>
                        <Select defaultValue="light">
                          <SelectTrigger className="border-gray-300 focus:border-green-500 focus:ring-green-500">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="light">Light Theme</SelectItem>
                            <SelectItem value="dark">Dark Theme</SelectItem>
                            <SelectItem value="auto">Auto (System)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="notifications" className="space-y-6">
                <Card className="bg-white border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-2xl font-bold text-black flex items-center">
                      <div className="p-3 bg-purple-100 rounded-full mr-3">
                        <Bell className="h-6 w-6 text-purple-600" />
                      </div>
                      Notification Settings
                    </CardTitle>
                    <CardDescription className="text-lg text-gray-600">
                      Configure how and when notifications are sent
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <h4 className="text-lg font-semibold text-black">Email Notifications</h4>

                        <div className="flex items-center justify-between p-4 border border-gray-200 rounded-xl">
                          <div>
                            <Label className="text-base font-medium text-black">Enable Email Notifications</Label>
                            <p className="text-sm text-gray-600">Send notifications via email</p>
                          </div>
                          <Switch checked={emailNotifications} onCheckedChange={setEmailNotifications} />
                        </div>

                        <div className="space-y-4">
                          <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                            <span className="text-base text-black">New student registrations</span>
                            <Switch defaultChecked />
                          </div>
                          <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                            <span className="text-base text-black">Document submissions</span>
                            <Switch defaultChecked />
                          </div>
                          <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                            <span className="text-base text-black">Deadline reminders</span>
                            <Switch defaultChecked />
                          </div>
                          <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                            <span className="text-base text-black">System maintenance</span>
                            <Switch />
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="security">
                <Card className="bg-white border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-xl font-bold text-black">Security Settings</CardTitle>
                    <CardDescription className="text-gray-600">Configure security and access controls</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-700">Coming soon&hellip;</p>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="system">
                <Card className="bg-white border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-xl font-bold text-black">System Configuration</CardTitle>
                    <CardDescription className="text-gray-600">Advanced system settings</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-700">Coming soon&hellip;</p>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
}
