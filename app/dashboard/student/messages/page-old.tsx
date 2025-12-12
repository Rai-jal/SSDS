"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MessageSquare, Send, Search, Plus, Paperclip, MoreHorizontal, Star } from "lucide-react"
import { StudentSidebar } from "@/components/student-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"

export default function StudentMessages() {
  const [selectedConversation, setSelectedConversation] = useState(1)
  const [newMessage, setNewMessage] = useState("")
  const [searchTerm, setSearchTerm] = useState("")

  const conversations = [
    {
      id: 1,
      name: "Dr. Sarah Johnson",
      role: "Primary Supervisor",
      avatar: "/placeholder.svg?height=40&width=40",
      lastMessage: "Great progress on the methodology chapter. I've left some comments for you to review.",
      timestamp: "2 hours ago",
      unread: 2,
      online: true,
    },
    {
      id: 2,
      name: "Dr. Michael Chen",
      role: "Secondary Supervisor",
      avatar: "/placeholder.svg?height=40&width=40",
      lastMessage: "The clinical data analysis looks promising. Let's discuss the next steps.",
      timestamp: "1 day ago",
      unread: 0,
      online: false,
    },
    {
      id: 3,
      name: "Research Group",
      role: "ML Healthcare Lab",
      avatar: "/placeholder.svg?height=40&width=40",
      lastMessage: "Weekly seminar scheduled for Thursday at 2 PM",
      timestamp: "2 days ago",
      unread: 1,
      online: true,
    },
    {
      id: 4,
      name: "Ethics Committee",
      role: "Review Board",
      avatar: "/placeholder.svg?height=40&width=40",
      lastMessage: "Your ethics application has been approved with minor conditions.",
      timestamp: "3 days ago",
      unread: 0,
      online: false,
    },
  ]

  const messages = [
    {
      id: 1,
      conversationId: 1,
      sender: "Dr. Sarah Johnson",
      content:
        "Hi Alice, I've reviewed your methodology chapter. Overall, it's excellent work! I've left some specific comments in the document.",
      timestamp: "10:30 AM",
      isOwn: false,
      attachments: ["methodology_comments.pdf"],
    },
    {
      id: 2,
      conversationId: 1,
      sender: "You",
      content:
        "Thank you for the feedback! I'll review the comments and make the necessary revisions. Should I schedule a meeting to discuss the major points?",
      timestamp: "10:45 AM",
      isOwn: true,
      attachments: [],
    },
    {
      id: 3,
      conversationId: 1,
      sender: "Dr. Sarah Johnson",
      content:
        "Yes, that would be great. How about Thursday at 2 PM in my office? We can go through the methodology section together.",
      timestamp: "11:00 AM",
      isOwn: false,
      attachments: [],
    },
    {
      id: 4,
      conversationId: 1,
      sender: "You",
      content: "Perfect! I'll be there. I'll also bring the revised data collection protocol we discussed last week.",
      timestamp: "11:15 AM",
      isOwn: true,
      attachments: [],
    },
    {
      id: 5,
      conversationId: 1,
      sender: "Dr. Sarah Johnson",
      content: "Great progress on the methodology chapter. I've left some comments for you to review.",
      timestamp: "2:30 PM",
      isOwn: false,
      attachments: [],
    },
  ]

  const currentConversation = conversations.find((c) => c.id === selectedConversation)
  const currentMessages = messages.filter((m) => m.conversationId === selectedConversation)

  const handleSendMessage = () => {
    if (newMessage.trim()) {
      // Add message logic here
      console.log("Sending message:", newMessage)
      setNewMessage("")
    }
  }

  const filteredConversations = conversations.filter(
    (conv) =>
      conv.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conv.role.toLowerCase().includes(searchTerm.toLowerCase()),
  )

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
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">Messages</h1>
                  <p className="text-lg text-gray-600">Communicate with supervisors and research team</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200">
                      <Plus className="h-5 w-5 mr-2" />
                      New Message
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle className="text-2xl font-bold text-gray-900">New Message</DialogTitle>
                      <DialogDescription className="text-lg text-gray-600">
                        Send a message to your supervisor or research team
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-6">
                      <div>
                        <label className="block text-base font-semibold text-gray-700 mb-3">To</label>
                        <Select>
                          <SelectTrigger className="h-12 text-base">
                            <SelectValue placeholder="Select recipient" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="sarah">Dr. Sarah Johnson</SelectItem>
                            <SelectItem value="michael">Dr. Michael Chen</SelectItem>
                            <SelectItem value="group">Research Group</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label className="block text-base font-semibold text-gray-700 mb-3">Subject</label>
                        <Input placeholder="Enter subject" className="h-12 text-base" />
                      </div>
                      <div>
                        <label className="block text-base font-semibold text-gray-700 mb-3">Message</label>
                        <Textarea placeholder="Type your message..." rows={4} className="text-base" />
                      </div>
                      <Button className="w-full bg-green-600 hover:bg-green-700 py-3 text-base font-semibold">
                        Send Message
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-hidden">
            <div className="flex h-full">
              {/* Conversations List */}
              <div className="w-full sm:w-96 border-r border-green-100 bg-white/80 backdrop-blur-sm flex flex-col">
                <div className="p-6 border-b border-green-100">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <Input
                      placeholder="Search conversations..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-12 h-12 text-base"
                    />
                  </div>
                </div>
                <div className="flex-1 overflow-auto">
                  {filteredConversations.map((conversation) => (
                    <div
                      key={conversation.id}
                      className={`p-6 border-b border-green-100 cursor-pointer hover:bg-green-50/50 transition-colors ${
                        selectedConversation === conversation.id ? "bg-green-50 border-green-200" : ""
                      }`}
                      onClick={() => setSelectedConversation(conversation.id)}
                    >
                      <div className="flex items-center space-x-4">
                        <div className="relative">
                          <Avatar className="h-12 w-12">
                            <AvatarImage src={conversation.avatar || "/placeholder.svg"} alt={conversation.name} />
                            <AvatarFallback className="text-base">
                              {conversation.name
                                .split(" ")
                                .map((n) => n[0])
                                .join("")}
                            </AvatarFallback>
                          </Avatar>
                          {conversation.online && (
                            <div className="absolute bottom-0 right-0 h-4 w-4 bg-green-500 border-2 border-white rounded-full"></div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h4 className="font-semibold text-lg text-gray-900 truncate">{conversation.name}</h4>
                            <span className="text-sm text-gray-500">{conversation.timestamp}</span>
                          </div>
                          <p className="text-base text-gray-600">{conversation.role}</p>
                          <p className="text-base text-gray-500 truncate">{conversation.lastMessage}</p>
                        </div>
                        {conversation.unread > 0 && (
                          <Badge className="bg-green-600 hover:bg-green-700 h-6 w-6 p-0 flex items-center justify-center text-sm">
                            {conversation.unread}
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Chat Area */}
              <div className="flex-1 flex flex-col bg-white/80 backdrop-blur-sm">
                {currentConversation ? (
                  <>
                    {/* Chat Header */}
                    <div className="p-6 border-b border-green-100">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="relative">
                            <Avatar className="h-12 w-12">
                              <AvatarImage
                                src={currentConversation.avatar || "/placeholder.svg"}
                                alt={currentConversation.name}
                              />
                              <AvatarFallback className="text-base">
                                {currentConversation.name
                                  .split(" ")
                                  .map((n) => n[0])
                                  .join("")}
                              </AvatarFallback>
                            </Avatar>
                            {currentConversation.online && (
                              <div className="absolute bottom-0 right-0 h-4 w-4 bg-green-500 border-2 border-white rounded-full"></div>
                            )}
                          </div>
                          <div>
                            <h3 className="font-semibold text-xl text-gray-900">{currentConversation.name}</h3>
                            <p className="text-base text-gray-600">{currentConversation.role}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-3">
                          <Button variant="outline" size="sm" className="hover:bg-green-50 hover:border-green-200">
                            <Star className="h-4 w-4" />
                          </Button>
                          <Button variant="outline" size="sm" className="hover:bg-green-50 hover:border-green-200">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-auto p-6 space-y-6">
                      {currentMessages.map((message) => (
                        <div key={message.id} className={`flex ${message.isOwn ? "justify-end" : "justify-start"}`}>
                          <div className={`max-w-xs lg:max-w-md ${message.isOwn ? "order-2" : "order-1"}`}>
                            <div
                              className={`p-4 rounded-lg ${
                                message.isOwn
                                  ? "bg-green-600 text-white shadow-lg"
                                  : "bg-white border border-green-100 shadow-md"
                              }`}
                            >
                              <p className="text-base">{message.content}</p>
                              {message.attachments.length > 0 && (
                                <div className="mt-3 space-y-2">
                                  {message.attachments.map((attachment, index) => (
                                    <div
                                      key={index}
                                      className={`flex items-center space-x-2 p-3 rounded ${
                                        message.isOwn ? "bg-green-500" : "bg-gray-50"
                                      }`}
                                    >
                                      <Paperclip className="h-4 w-4" />
                                      <span className="text-sm">{attachment}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                            <p className={`text-sm text-gray-500 mt-2 ${message.isOwn ? "text-right" : "text-left"}`}>
                              {message.timestamp}
                            </p>
                          </div>
                          {!message.isOwn && (
                            <Avatar className="h-10 w-10 order-1 mr-3">
                              <AvatarImage
                                src={currentConversation.avatar || "/placeholder.svg"}
                                alt={message.sender}
                              />
                              <AvatarFallback className="text-sm">
                                {message.sender
                                  .split(" ")
                                  .map((n) => n[0])
                                  .join("")}
                              </AvatarFallback>
                            </Avatar>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Message Input */}
                    <div className="p-6 border-t border-green-100">
                      <div className="flex items-end space-x-4">
                        <div className="flex-1">
                          <Textarea
                            placeholder="Type your message..."
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            rows={2}
                            className="resize-none text-base"
                            onKeyPress={(e) => {
                              if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault()
                                handleSendMessage()
                              }
                            }}
                          />
                        </div>
                        <div className="flex flex-col space-y-2">
                          <Button variant="outline" size="sm" className="hover:bg-green-50 hover:border-green-200">
                            <Paperclip className="h-4 w-4" />
                          </Button>
                          <Button onClick={handleSendMessage} size="sm" className="bg-green-600 hover:bg-green-700">
                            <Send className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center">
                    <div className="text-center">
                      <MessageSquare className="h-20 w-20 text-gray-300 mx-auto mb-6" />
                      <h3 className="text-2xl font-semibold text-gray-900 mb-3">No conversation selected</h3>
                      <p className="text-lg text-gray-600">Choose a conversation from the sidebar to start messaging</p>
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
