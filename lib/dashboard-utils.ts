import { useState } from 'react'

// Dashboard utility functions for common functionality across all dashboard pages

// Simple toast implementation
export const showToast = (title: string, description: string, type: 'success' | 'error' | 'info' = 'success') => {
  const toast = document.createElement('div')
  toast.className = `fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg max-w-sm ${
    type === 'success' ? 'bg-green-500 text-white' : 
    type === 'error' ? 'bg-red-500 text-white' : 
    'bg-blue-500 text-white'
  }`
  toast.innerHTML = `
    <div class="font-semibold">${title}</div>
    <div class="text-sm opacity-90">${description}</div>
  `
  document.body.appendChild(toast)
  
  setTimeout(() => {
    if (document.body.contains(toast)) {
      document.body.removeChild(toast)
    }
  }, 3000)
}

// Common action handlers
export const dashboardActions = {
  // Export functionality
  exportData: async (data: any[], filename: string) => {
    const csvContent = `Name,Department,Status\n${data.map(item => 
      `${item.name || item.title},${item.department || item.type},${item.status || 'active'}`
    ).join('\n')}`
    
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${filename}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
    
    showToast("Export successful", `${filename} has been downloaded`)
  },

  // Delete confirmation
  confirmDelete: (itemName: string, onConfirm: () => void) => {
    if (confirm(`Are you sure you want to delete ${itemName}?`)) {
      onConfirm()
    }
  },

  // Quick actions
  quickAction: (action: string) => {
    showToast("Quick Action", `${action} initiated successfully`)
  },

  // Navigation helpers
  navigateTo: (path: string) => {
    // In a real app, this would use Next.js router
    showToast("Navigation", `Redirecting to ${path}`)
  },

  // Form submission
  submitForm: async (formData: any, endpoint: string) => {
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))
      showToast("Success", "Form submitted successfully")
      return true
    } catch (error) {
      showToast("Error", "Failed to submit form", "error")
      return false
    }
  },

  // File upload
  uploadFile: async (file: File, maxSize: number = 5 * 1024 * 1024) => {
    if (file.size > maxSize) {
      showToast("File too large", `Please select a file smaller than ${maxSize / 1024 / 1024}MB`, "error")
      return false
    }

    try {
      // Simulate upload
      await new Promise(resolve => setTimeout(resolve, 1500))
      showToast("Upload successful", `${file.name} has been uploaded`)
      return true
    } catch (error) {
      showToast("Upload failed", "Failed to upload file", "error")
      return false
    }
  },

  // Status updates
  updateStatus: async (itemId: string, newStatus: string) => {
    try {
      await new Promise(resolve => setTimeout(resolve, 800))
      showToast("Status updated", `Status changed to ${newStatus}`)
      return true
    } catch (error) {
      showToast("Update failed", "Failed to update status", "error")
      return false
    }
  },

  // Meeting scheduling
  scheduleMeeting: async (participants: string[], date: string, time: string) => {
    try {
      await new Promise(resolve => setTimeout(resolve, 1200))
      showToast("Meeting scheduled", `Meeting with ${participants.join(', ')} scheduled for ${date} at ${time}`)
      return true
    } catch (error) {
      showToast("Scheduling failed", "Failed to schedule meeting", "error")
      return false
    }
  },

  // Message sending
  sendMessage: async (recipient: string, message: string) => {
    try {
      await new Promise(resolve => setTimeout(resolve, 600))
      showToast("Message sent", `Message sent to ${recipient}`)
      return true
    } catch (error) {
      showToast("Send failed", "Failed to send message", "error")
      return false
    }
  },

  // Document submission
  submitDocument: async (documentName: string, documentType: string) => {
    try {
      await new Promise(resolve => setTimeout(resolve, 1000))
      showToast("Document submitted", `${documentName} has been submitted for review`)
      return true
    } catch (error) {
      showToast("Submission failed", "Failed to submit document", "error")
      return false
    }
  },

  // Progress tracking
  updateProgress: async (milestone: string, progress: number) => {
    try {
      await new Promise(resolve => setTimeout(resolve, 500))
      showToast("Progress updated", `${milestone} progress set to ${progress}%`)
      return true
    } catch (error) {
      showToast("Update failed", "Failed to update progress", "error")
      return false
    }
  }
}

// Mock data generators
export const mockData = {
  generateStudents: (count: number = 10) => {
    const names = ["Alice", "Bob", "Carol", "David", "Eve", "Frank", "Grace", "Henry", "Ivy", "Jack"]
    const departments = ["Computer Science", "Engineering", "Biology", "Physics", "Mathematics"]
    const statuses = ["on-track", "behind", "ahead"]
    
    return Array.from({ length: count }, (_, i) => ({
      id: i + 1,
      name: names[i % names.length] + " " + String.fromCharCode(65 + i),
      studentId: `CU2024${String(i + 1).padStart(3, '0')}`,
      department: departments[i % departments.length],
      progress: Math.floor(Math.random() * 100),
      status: statuses[Math.floor(Math.random() * statuses.length)],
      email: `${names[i % names.length].toLowerCase()}@student.edu`
    }))
  },

  generateSupervisors: (count: number = 5) => {
    const names = ["Dr. Sarah Johnson", "Prof. Michael Kamara", "Dr. Emily Bangura", "Prof. James Conteh", "Dr. Fatima Sesay"]
    const departments = ["Computer Science", "Engineering", "Biology", "Physics", "Mathematics"]
    
    return Array.from({ length: count }, (_, i) => ({
      id: i + 1,
      name: names[i % names.length],
      department: departments[i % departments.length],
      students: Math.floor(Math.random() * 15) + 1,
      email: `${names[i % names.length].toLowerCase().replace(/\s/g, '.')}@cu.sl`,
      status: Math.random() > 0.2 ? "active" : "inactive"
    }))
  },

  generateActivities: (count: number = 5) => {
    const activities = [
      { type: "document", title: "Chapter Submitted", description: "Submitted new chapter for review" },
      { type: "meeting", title: "Supervisor Meeting", description: "Scheduled meeting with supervisor" },
      { type: "message", title: "New Feedback", description: "Received feedback on submission" },
      { type: "milestone", title: "Milestone Completed", description: "Completed important milestone" }
    ]
    
    return Array.from({ length: count }, (_, i) => ({
      id: i + 1,
      ...activities[i % activities.length],
      timestamp: `${Math.floor(Math.random() * 24)} hours ago`
    }))
  }
} 