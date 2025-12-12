"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  User,
  Mail,
  Bell,
  Shield,
  Palette,
  Camera,
  Save,
  Eye,
  EyeOff,
  Smartphone,
  Monitor,
  Moon,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react"
import { StudentSidebar } from "@/components/student-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"

export default function StudentSettings() {
  const [showPassword, setShowPassword] = useState(false)
  const [notifications, setNotifications] = useState({
    email: true,
    push: true,
    sms: false,
    desktop: true,
  })
  const [privacy, setPrivacy] = useState({
    profileVisible: true,
    showProgress: true,
    allowMessages: true,
  })
  const [preferences, setPreferences] = useState({
    theme: "light",
    language: "en",
    timezone: "UTC",
    soundEnabled: true,
  })

  const handleNotificationChange = (key: string, value: boolean) => {
    setNotifications((prev) => ({ ...prev, [key]: value }))
  }

  const handlePrivacyChange = (key: string, value: boolean) => {
    setPrivacy((prev) => ({ ...prev, [key]: value }))
  }

  const handlePreferenceChange = (key: string, value: string | boolean) => {
    setPreferences((prev) => ({ ...prev, [key]: value }))
  }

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
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">Settings</h1>
                  <p className="text-lg text-gray-600">Manage your account preferences and privacy settings</p>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <Button className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200">
                  <Save className="h-5 w-5 mr-2" />
                  Save Changes
                </Button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-auto p-6">
            <div className="max-w-4xl mx-auto">
              <Tabs defaultValue="profile" className="space-y-8">
                <TabsList className="grid w-full grid-cols-5 bg-white shadow-lg border-green-100">
                  <TabsTrigger
                    value="profile"
                    className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                  >
                    Profile
                  </TabsTrigger>
                  <TabsTrigger
                    value="notifications"
                    className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                  >
                    Notifications
                  </TabsTrigger>
                  <TabsTrigger
                    value="privacy"
                    className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                  >
                    Privacy
                  </TabsTrigger>
                  <TabsTrigger
                    value="preferences"
                    className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                  >
                    Preferences
                  </TabsTrigger>
                  <TabsTrigger
                    value="security"
                    className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                  >
                    Security
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="profile" className="space-y-8">
                  <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                    <CardHeader>
                      <CardTitle className="flex items-center text-2xl font-bold text-gray-900">
                        <User className="h-6 w-6 mr-3 text-green-600" />
                        Profile Information
                      </CardTitle>
                      <CardDescription className="text-lg text-gray-600">
                        Update your personal information and profile picture
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-8">
                      {/* Profile Picture */}
                      <div className="flex items-center space-x-6">
                        <Avatar className="h-24 w-24">
                          <AvatarImage src="/placeholder.svg?height=96&width=96" alt="Profile" />
                          <AvatarFallback className="text-2xl">AS</AvatarFallback>
                        </Avatar>
                        <div>
                          <h4 className="font-semibold text-xl text-gray-900 mb-2">Profile Picture</h4>
                          <p className="text-base text-gray-600 mb-4">Upload a new profile picture</p>
                          <Button variant="outline" className="hover:bg-green-50 hover:border-green-200">
                            <Camera className="h-4 w-4 mr-2" />
                            Change Picture
                          </Button>
                        </div>
                      </div>

                      {/* Personal Information */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <Label htmlFor="firstName" className="text-base font-semibold text-gray-700">
                            First Name
                          </Label>
                          <Input id="firstName" defaultValue="Alice" className="mt-2 h-12 text-base" />
                        </div>
                        <div>
                          <Label htmlFor="lastName" className="text-base font-semibold text-gray-700">
                            Last Name
                          </Label>
                          <Input id="lastName" defaultValue="Smith" className="mt-2 h-12 text-base" />
                        </div>
                        <div>
                          <Label htmlFor="email" className="text-base font-semibold text-gray-700">
                            Email Address
                          </Label>
                          <Input
                            id="email"
                            type="email"
                            defaultValue="alice.smith@university.edu"
                            className="mt-2 h-12 text-base"
                          />
                        </div>
                        <div>
                          <Label htmlFor="phone" className="text-base font-semibold text-gray-700">
                            Phone Number
                          </Label>
                          <Input id="phone" defaultValue="+1 (555) 123-4567" className="mt-2 h-12 text-base" />
                        </div>
                        <div>
                          <Label htmlFor="studentId" className="text-base font-semibold text-gray-700">
                            Student ID
                          </Label>
                          <Input
                            id="studentId"
                            defaultValue="STU2024001"
                            disabled
                            className="mt-2 h-12 text-base bg-gray-50"
                          />
                        </div>
                        <div>
                          <Label htmlFor="department" className="text-base font-semibold text-gray-700">
                            Department
                          </Label>
                          <Input
                            id="department"
                            defaultValue="Computer Science"
                            disabled
                            className="mt-2 h-12 text-base bg-gray-50"
                          />
                        </div>
                      </div>

                      {/* Bio */}
                      <div>
                        <Label htmlFor="bio" className="text-base font-semibold text-gray-700">
                          Bio
                        </Label>
                        <Textarea
                          id="bio"
                          placeholder="Tell us about yourself and your research interests..."
                          rows={4}
                          className="mt-2 text-base"
                          defaultValue="PhD candidate in Computer Science focusing on machine learning applications in healthcare. Passionate about developing AI solutions that can improve patient outcomes and healthcare delivery."
                        />
                      </div>

                      {/* Research Information */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <Label htmlFor="researchArea" className="text-base font-semibold text-gray-700">
                            Research Area
                          </Label>
                          <Input
                            id="researchArea"
                            defaultValue="Machine Learning in Healthcare"
                            className="mt-2 h-12 text-base"
                          />
                        </div>
                        <div>
                          <Label htmlFor="expectedGraduation" className="text-base font-semibold text-gray-700">
                            Expected Graduation
                          </Label>
                          <Input
                            id="expectedGraduation"
                            type="date"
                            defaultValue="2025-05-15"
                            className="mt-2 h-12 text-base"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="notifications" className="space-y-8">
                  <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                    <CardHeader>
                      <CardTitle className="flex items-center text-2xl font-bold text-gray-900">
                        <Bell className="h-6 w-6 mr-3 text-green-600" />
                        Notification Preferences
                      </CardTitle>
                      <CardDescription className="text-lg text-gray-600">
                        Choose how you want to receive notifications
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-8">
                      {/* Notification Types */}
                      <div className="space-y-6">
                        <div className="flex items-center justify-between p-6 border border-green-100 rounded-lg">
                          <div className="flex items-center space-x-4">
                            <Mail className="h-6 w-6 text-blue-600" />
                            <div>
                              <h4 className="font-semibold text-lg text-gray-900">Email Notifications</h4>
                              <p className="text-base text-gray-600">Receive notifications via email</p>
                            </div>
                          </div>
                          <Switch
                            checked={notifications.email}
                            onCheckedChange={(value) => handleNotificationChange("email", value)}
                          />
                        </div>

                        <div className="flex items-center justify-between p-6 border border-green-100 rounded-lg">
                          <div className="flex items-center space-x-4">
                            <Smartphone className="h-6 w-6 text-green-600" />
                            <div>
                              <h4 className="font-semibold text-lg text-gray-900">Push Notifications</h4>
                              <p className="text-base text-gray-600">Receive push notifications on your device</p>
                            </div>
                          </div>
                          <Switch
                            checked={notifications.push}
                            onCheckedChange={(value) => handleNotificationChange("push", value)}
                          />
                        </div>

                        <div className="flex items-center justify-between p-6 border border-green-100 rounded-lg">
                          <div className="flex items-center space-x-4">
                            <Monitor className="h-6 w-6 text-purple-600" />
                            <div>
                              <h4 className="font-semibold text-lg text-gray-900">Desktop Notifications</h4>
                              <p className="text-base text-gray-600">Show notifications on your desktop</p>
                            </div>
                          </div>
                          <Switch
                            checked={notifications.desktop}
                            onCheckedChange={(value) => handleNotificationChange("desktop", value)}
                          />
                        </div>

                        <div className="flex items-center justify-between p-6 border border-green-100 rounded-lg">
                          <div className="flex items-center space-x-4">
                            <Smartphone className="h-6 w-6 text-orange-600" />
                            <div>
                              <h4 className="font-semibold text-lg text-gray-900">SMS Notifications</h4>
                              <p className="text-base text-gray-600">Receive important updates via SMS</p>
                            </div>
                          </div>
                          <Switch
                            checked={notifications.sms}
                            onCheckedChange={(value) => handleNotificationChange("sms", value)}
                          />
                        </div>
                      </div>

                      {/* Notification Categories */}
                      <div>
                        <h4 className="font-semibold text-xl text-gray-900 mb-6">Notification Categories</h4>
                        <div className="space-y-4">
                          {[
                            {
                              name: "Supervisor Messages",
                              description: "Messages from your supervisor",
                              enabled: true,
                            },
                            {
                              name: "Deadline Reminders",
                              description: "Upcoming deadlines and milestones",
                              enabled: true,
                            },
                            {
                              name: "Meeting Invitations",
                              description: "New meeting requests and updates",
                              enabled: true,
                            },
                            { name: "Document Reviews", description: "Feedback on submitted documents", enabled: true },
                            { name: "System Updates", description: "Platform updates and maintenance", enabled: false },
                          ].map((category, index) => (
                            <div
                              key={index}
                              className="flex items-center justify-between p-4 border border-green-100 rounded-lg"
                            >
                              <div>
                                <h5 className="font-semibold text-base text-gray-900">{category.name}</h5>
                                <p className="text-sm text-gray-600">{category.description}</p>
                              </div>
                              <Switch defaultChecked={category.enabled} />
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="privacy" className="space-y-8">
                  <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                    <CardHeader>
                      <CardTitle className="flex items-center text-2xl font-bold text-gray-900">
                        <Shield className="h-6 w-6 mr-3 text-green-600" />
                        Privacy Settings
                      </CardTitle>
                      <CardDescription className="text-lg text-gray-600">
                        Control who can see your information and activity
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-8">
                      <div className="space-y-6">
                        <div className="flex items-center justify-between p-6 border border-green-100 rounded-lg">
                          <div>
                            <h4 className="font-semibold text-lg text-gray-900">Profile Visibility</h4>
                            <p className="text-base text-gray-600">
                              Allow other students and supervisors to view your profile
                            </p>
                          </div>
                          <Switch
                            checked={privacy.profileVisible}
                            onCheckedChange={(value) => handlePrivacyChange("profileVisible", value)}
                          />
                        </div>

                        <div className="flex items-center justify-between p-6 border border-green-100 rounded-lg">
                          <div>
                            <h4 className="font-semibold text-lg text-gray-900">Show Progress</h4>
                            <p className="text-base text-gray-600">Display your research progress to supervisors</p>
                          </div>
                          <Switch
                            checked={privacy.showProgress}
                            onCheckedChange={(value) => handlePrivacyChange("showProgress", value)}
                          />
                        </div>

                        <div className="flex items-center justify-between p-6 border border-green-100 rounded-lg">
                          <div>
                            <h4 className="font-semibold text-lg text-gray-900">Allow Messages</h4>
                            <p className="text-base text-gray-600">Allow other users to send you messages</p>
                          </div>
                          <Switch
                            checked={privacy.allowMessages}
                            onCheckedChange={(value) => handlePrivacyChange("allowMessages", value)}
                          />
                        </div>
                      </div>

                      {/* Data Management */}
                      <div>
                        <h4 className="font-semibold text-xl text-gray-900 mb-6">Data Management</h4>
                        <div className="space-y-4">
                          <Button
                            variant="outline"
                            className="w-full justify-start py-4 text-base hover:bg-green-50 hover:border-green-200"
                          >
                            Download My Data
                          </Button>
                          <Button
                            variant="outline"
                            className="w-full justify-start py-4 text-base hover:bg-red-50 hover:border-red-200 hover:text-red-600"
                          >
                            Delete My Account
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="preferences" className="space-y-8">
                  <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                    <CardHeader>
                      <CardTitle className="flex items-center text-2xl font-bold text-gray-900">
                        <Palette className="h-6 w-6 mr-3 text-green-600" />
                        Preferences
                      </CardTitle>
                      <CardDescription className="text-lg text-gray-600">Customize your experience</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-8">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* Theme */}
                        <div>
                          <Label className="text-base font-semibold text-gray-700 mb-4 block">Theme</Label>
                          <div className="space-y-3">
                            <div className="flex items-center space-x-3">
                              <input
                                type="radio"
                                id="light"
                                name="theme"
                                value="light"
                                checked={preferences.theme === "light"}
                                onChange={(e) => handlePreferenceChange("theme", e.target.value)}
                                className="w-4 h-4 text-green-600"
                              />
                              <Label htmlFor="light" className="flex items-center text-base text-gray-700">
                                <Sun className="h-5 w-5 mr-2" />
                                Light Mode
                              </Label>
                            </div>
                            <div className="flex items-center space-x-3">
                              <input
                                type="radio"
                                id="dark"
                                name="theme"
                                value="dark"
                                checked={preferences.theme === "dark"}
                                onChange={(e) => handlePreferenceChange("theme", e.target.value)}
                                className="w-4 h-4 text-green-600"
                              />
                              <Label htmlFor="dark" className="flex items-center text-base text-gray-700">
                                <Moon className="h-5 w-5 mr-2" />
                                Dark Mode
                              </Label>
                            </div>
                          </div>
                        </div>

                        {/* Language */}
                        <div>
                          <Label htmlFor="language" className="text-base font-semibold text-gray-700">
                            Language
                          </Label>
                          <Select
                            value={preferences.language}
                            onValueChange={(value) => handlePreferenceChange("language", value)}
                          >
                            <SelectTrigger className="mt-2 h-12 text-base">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="en">English</SelectItem>
                              <SelectItem value="es">Spanish</SelectItem>
                              <SelectItem value="fr">French</SelectItem>
                              <SelectItem value="de">German</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Timezone */}
                        <div>
                          <Label htmlFor="timezone" className="text-base font-semibold text-gray-700">
                            Timezone
                          </Label>
                          <Select
                            value={preferences.timezone}
                            onValueChange={(value) => handlePreferenceChange("timezone", value)}
                          >
                            <SelectTrigger className="mt-2 h-12 text-base">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="UTC">UTC</SelectItem>
                              <SelectItem value="EST">Eastern Time</SelectItem>
                              <SelectItem value="PST">Pacific Time</SelectItem>
                              <SelectItem value="GMT">Greenwich Mean Time</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Sound */}
                        <div>
                          <Label className="text-base font-semibold text-gray-700 mb-4 block">Sound</Label>
                          <div className="flex items-center justify-between p-4 border border-green-100 rounded-lg">
                            <div className="flex items-center space-x-3">
                              {preferences.soundEnabled ? (
                                <Volume2 className="h-5 w-5 text-green-600" />
                              ) : (
                                <VolumeX className="h-5 w-5 text-gray-400" />
                              )}
                              <span className="text-base text-gray-700">Enable Sounds</span>
                            </div>
                            <Switch
                              checked={preferences.soundEnabled}
                              onCheckedChange={(value) => handlePreferenceChange("soundEnabled", value)}
                            />
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="security" className="space-y-8">
                  <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                    <CardHeader>
                      <CardTitle className="flex items-center text-2xl font-bold text-gray-900">
                        <Shield className="h-6 w-6 mr-3 text-green-600" />
                        Security Settings
                      </CardTitle>
                      <CardDescription className="text-lg text-gray-600">
                        Manage your account security and password
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-8">
                      {/* Change Password */}
                      <div>
                        <h4 className="font-semibold text-xl text-gray-900 mb-6">Change Password</h4>
                        <div className="space-y-6">
                          <div>
                            <Label htmlFor="currentPassword" className="text-base font-semibold text-gray-700">
                              Current Password
                            </Label>
                            <div className="relative mt-2">
                              <Input
                                id="currentPassword"
                                type={showPassword ? "text" : "password"}
                                className="h-12 text-base pr-12"
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute right-2 top-1/2 transform -translate-y-1/2"
                                onClick={() => setShowPassword(!showPassword)}
                              >
                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </Button>
                            </div>
                          </div>
                          <div>
                            <Label htmlFor="newPassword" className="text-base font-semibold text-gray-700">
                              New Password
                            </Label>
                            <Input id="newPassword" type="password" className="mt-2 h-12 text-base" />
                          </div>
                          <div>
                            <Label htmlFor="confirmPassword" className="text-base font-semibold text-gray-700">
                              Confirm New Password
                            </Label>
                            <Input id="confirmPassword" type="password" className="mt-2 h-12 text-base" />
                          </div>
                          <Button className="bg-green-600 hover:bg-green-700 px-6 py-3 text-base font-semibold">
                            Update Password
                          </Button>
                        </div>
                      </div>

                      {/* Two-Factor Authentication */}
                      <div>
                        <h4 className="font-semibold text-xl text-gray-900 mb-6">Two-Factor Authentication</h4>
                        <div className="p-6 border border-green-100 rounded-lg">
                          <div className="flex items-center justify-between">
                            <div>
                              <h5 className="font-semibold text-lg text-gray-900">Enable 2FA</h5>
                              <p className="text-base text-gray-600">Add an extra layer of security to your account</p>
                            </div>
                            <Badge variant="outline" className="px-4 py-2 text-base border-red-200 text-red-700">
                              Disabled
                            </Badge>
                          </div>
                          <Button variant="outline" className="mt-4 hover:bg-green-50 hover:border-green-200">
                            Enable Two-Factor Authentication
                          </Button>
                        </div>
                      </div>

                      {/* Active Sessions */}
                      <div>
                        <h4 className="font-semibold text-xl text-gray-900 mb-6">Active Sessions</h4>
                        <div className="space-y-4">
                          {[
                            {
                              device: "MacBook Pro",
                              location: "New York, NY",
                              lastActive: "Current session",
                              current: true,
                            },
                            {
                              device: "iPhone 13",
                              location: "New York, NY",
                              lastActive: "2 hours ago",
                              current: false,
                            },
                            {
                              device: "Chrome Browser",
                              location: "Boston, MA",
                              lastActive: "1 day ago",
                              current: false,
                            },
                          ].map((session, index) => (
                            <div
                              key={index}
                              className="flex items-center justify-between p-4 border border-green-100 rounded-lg"
                            >
                              <div>
                                <h5 className="font-semibold text-base text-gray-900">{session.device}</h5>
                                <p className="text-sm text-gray-600">
                                  {session.location} • {session.lastActive}
                                </p>
                              </div>
                              <div className="flex items-center space-x-3">
                                {session.current && <Badge className="bg-green-100 text-green-800">Current</Badge>}
                                {!session.current && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="hover:bg-red-50 hover:border-red-200 hover:text-red-600"
                                  >
                                    Revoke
                                  </Button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
}
