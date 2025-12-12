"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, Send, Paperclip, MessageSquare, Plus } from "lucide-react"
import { SupervisorSidebar } from "@/components/supervisor-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"

export default function SupervisorMessagesPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedConversation, setSelectedConversation] = useState<number | null>(1)
  const [newMessage, setNewMessage] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")

  const conversations = [
    {
      id: 1,
      student: "Alice Smith",
      studentId: "CS2024001",
      avatar: "/placeholder.svg?height=40&width=40",
      lastMessage: "Thank you for the feedback on my methodology chapter. I'll revise it accordingly.",
      timestamp: "2 hours ago",
      unread: 0,
      status: "active",
      project: "Machine Learning in Healthcare",
    },
    {
      id: 2,
      student: "Bob Wilson",
      studentId: "CS2024002",
      avatar: "/placeholder.svg?height=40&width=40",
      lastMessage: "Could we schedule a meeting to discuss the research proposal revisions?",
      timestamp: "1 day ago",
      unread: 2,
      status: "pending",
      project: "Blockchain Security Analysis",
    },
    {
      id: 3,
      student: "Carol Davis",
      studentId: "CS2024003",
      avatar: "/placeholder.svg?height=40&width=40",
      lastMessage: "I've submitted the final draft. Looking forward to your review.",
      timestamp: "2 days ago",
      unread: 0,
      status: "completed",
      project: "AI Ethics Framework",
    },
    {
      id: 4,
      student: "David Chen",
      studentId: "CS2024004",
      avatar: "/placeholder.svg?height=40&width=40",
      lastMessage: "The quantum simulation results are ready for review.",
      timestamp: "3 days ago",
      unread: 1,
      status: "active",
      project: "Quantum Computing Applications",
    },
  ]

  const messages = [
    {
      id: 1,
      conversationId: 1,
      sender: "student",
      content:
        "Hi Dr. Johnson, I hope you're doing well. I wanted to follow up on the methodology chapter I submitted last week.",
      timestamp: "2024-04-15 09:00",
      read: true,
    },
    {
      id: 2,
      conversationId: 1,
      sender: "supervisor",
      content:
        "Hello Alice, I've reviewed your methodology chapter. Overall, it's well-structured, but I have some suggestions for improvement. The data collection section needs more detail about your sampling strategy.",
      timestamp: "2024-04-15 14:30",
      read: true,
    },
    {
      id: 3,
      conversationId: 1,
      sender: "student",
      content:
        "Thank you for the feedback on my methodology chapter. I'll revise it accordingly. Could you clarify what specific aspects of the sampling strategy you'd like me to elaborate on?",
      timestamp: "2024-04-15 16:45",
      read: true,
    },
    {
      id: 4,
      conversationId: 1,
      sender: "supervisor",
      content:
        "Please focus on: 1) Sample size justification, 2) Inclusion/exclusion criteria, 3) Recruitment methods. Also, consider adding a flowchart to visualize the sampling process.",
      timestamp: "2024-04-15 17:15",
      read: true,
    },
  ]

  const filteredConversations = conversations.filter((conversation) => {
    const matchesSearch =
      conversation.student.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conversation.project.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conversation.studentId.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesFilter = filterStatus === "all" || conversation.status === filterStatus
    return matchesSearch && matchesFilter
  })

  const selectedConversationData = conversations.find((c) => c.id === selectedConversation)
  const conversationMessages = messages.filter((m) => m.conversationId === selectedConversation)

  const handleSendMessage = () => {
    if (newMessage.trim()) {
      // In a real app, this would send the message to the backend
      console.log("Sending message:", newMessage)
      setNewMessage("")
    }
  }

  return (
    <SidebarProvider>
      <div className="flex h-screen bg-gray-50">
        <SupervisorSidebar />

        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <header className="bg-white border-b px-4 sm:px-6 py-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <SidebarTrigger className="-ml-1" />
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Messages</h1>
                  <p className="text-sm sm:text-base text-gray-600">Communicate with your students</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
                <Button className="w-full sm:w-auto">
                  <Plus className="h-4 w-4 mr-2" />
                  New Message
                </Button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-hidden">
            <div className="flex h-full">
              {/* Conversations List */}
              <div className="w-full md:w-1/3 border-r bg-white flex flex-col">
                {/* Search and Filter */}
                <div className="p-4 border-b">
                  <div className="space-y-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        placeholder="Search conversations..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    <Select value={filterStatus} onValueChange={setFilterStatus}>
                      <SelectTrigger>
                        <SelectValue placeholder="Filter by status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Conversations</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="pending">Pending Response</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Conversations */}
                <div className="flex-1 overflow-auto">
                  {filteredConversations.map((conversation) => (
                    <div
                      key={conversation.id}
                      className={`p-4 border-b cursor-pointer hover:bg-gray-50 ${
                        selectedConversation === conversation.id ? "bg-blue-50 border-blue-200" : ""
                      }`}
                      onClick={() => setSelectedConversation(conversation.id)}
                    >
                      <div className="flex items-start space-x-3">
                        <Avatar>
                          <AvatarImage src={conversation.avatar || "/placeholder.svg"} alt={conversation.student} />
                          <AvatarFallback>
                            {conversation.student
                              .split(" ")
                              .map((n) => n[0])
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <h4 className="font-medium truncate">{conversation.student}</h4>
                            <div className="flex items-center space-x-2">
                              {conversation.unread > 0 && (
                                <Badge variant="destructive" className="text-xs">
                                  {conversation.unread}
                                </Badge>
                              )}
                              <span className="text-xs text-gray-500">{conversation.timestamp}</span>
                            </div>
                          </div>
                          <p className="text-sm text-gray-600 truncate mb-1">{conversation.project}</p>
                          <p className="text-sm text-gray-500 truncate">{conversation.lastMessage}</p>
                          <div className="flex items-center justify-between mt-2">
                            <Badge
                              variant={
                                conversation.status === "active"
                                  ? "default"
                                  : conversation.status === "pending"
                                    ? "secondary"
                                    : "outline"
                              }
                              className="text-xs"
                            >
                              {conversation.status}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Message Thread */}
              <div className="flex-1 flex flex-col bg-white">
                {selectedConversationData ? (
                  <>
                    {/* Conversation Header */}
                    <div className="p-4 border-b">
                      <div className="flex items-center space-x-3">
                        <Avatar>
                          <AvatarImage
                            src={selectedConversationData.avatar || "/placeholder.svg"}
                            alt={selectedConversationData.student}
                          />
                          <AvatarFallback>
                            {selectedConversationData.student
                              .split(" ")
                              .map((n) => n[0])
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h3 className="font-medium">{selectedConversationData.student}</h3>
                          <p className="text-sm text-gray-600">{selectedConversationData.project}</p>
                        </div>
                      </div>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-auto p-4 space-y-4">
                      {conversationMessages.map((message) => (
                        <div
                          key={message.id}
                          className={`flex ${message.sender === "supervisor" ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                              message.sender === "supervisor" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-900"
                            }`}
                          >
                            <p className="text-sm">{message.content}</p>
                            <p
                              className={`text-xs mt-1 ${
                                message.sender === "supervisor" ? "text-blue-100" : "text-gray-500"
                              }`}
                            >
                              {new Date(message.timestamp).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Message Input */}
                    <div className="p-4 border-t">
                      <div className="flex space-x-2">
                        <Textarea
                          placeholder="Type your message..."
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          rows={3}
                          className="flex-1"
                        />
                        <div className="flex flex-col space-y-2">
                          <Button size="sm" variant="outline">
                            <Paperclip className="h-4 w-4" />
                          </Button>
                          <Button size="sm" onClick={handleSendMessage}>
                            <Send className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center">
                    <div className="text-center text-gray-500">
                      <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>Select a conversation to start messaging</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
}
