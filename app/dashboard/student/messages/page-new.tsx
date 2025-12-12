"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { MessageSquare, Send, Search, Plus, Paperclip, MoreHorizontal, Trash2, Loader2 } from "lucide-react"
import { StudentSidebar } from "@/components/student-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { AuthGuard } from "@/components/auth-guard"
import { useAuth } from "@/contexts/auth-context"
import { useToast } from "@/components/ui/use-toast"

interface Message {
  id: string
  project_id: string
  sender_id: string
  recipient_id: string
  content: string
  is_read: boolean
  created_at: string
  sender?: {
    id: string
    first_name: string
    last_name: string
    email: string
  }
  recipient?: {
    id: string
    first_name: string
    last_name: string
    email: string
  }
}

interface Conversation {
  id: string
  participant: {
    id: string
    first_name: string
    last_name: string
    email: string
  }
  lastMessage?: Message
  unreadCount: number
}

export default function StudentMessages() {
  const { user } = useAuth()
  const { toast } = useToast()
  const router = useRouter()
  const messagesEndRef = useRef<HTMLDivElement>(null)
  
  const [isLoading, setIsLoading] = useState(true)
  const [project, setProject] = useState<any>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null)
  const [newMessage, setNewMessage] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [newMessageDialogOpen, setNewMessageDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null)
  const [sending, setSending] = useState(false)

  // Fetch project and messages
  const fetchData = async () => {
    setIsLoading(true)
    try {
      // Get project
      const projectsResponse = await fetch("/api/projects")
      if (!projectsResponse.ok) throw new Error("Failed to fetch project")
      const projects = await projectsResponse.json()
      const studentProject = projects.find((p: any) => p.student_id === user?.id) || projects[0]
      
      if (!studentProject) {
        setIsLoading(false)
        return
      }
      
      setProject(studentProject)

      // Fetch messages
      const messagesResponse = await fetch(`/api/messages?projectId=${studentProject.id}`)
      if (!messagesResponse.ok) throw new Error("Failed to fetch messages")
      const messagesData: Message[] = await messagesResponse.json()
      setMessages(messagesData)

      // Build conversations from messages
      const conversationMap = new Map<string, Conversation>()
      
      messagesData.forEach((message) => {
        const otherUserId = message.sender_id === user?.id ? message.recipient_id : message.sender_id
        const otherUser = message.sender_id === user?.id ? message.recipient : message.sender
        
        if (!otherUser) return

        if (!conversationMap.has(otherUserId)) {
          conversationMap.set(otherUserId, {
            id: otherUserId,
            participant: otherUser,
            unreadCount: 0,
          })
        }

        const conversation = conversationMap.get(otherUserId)!
        if (!conversation.lastMessage || new Date(message.created_at) > new Date(conversation.lastMessage.created_at)) {
          conversation.lastMessage = message
        }
        if (!message.is_read && message.recipient_id === user?.id) {
          conversation.unreadCount++
        }
      })

      setConversations(Array.from(conversationMap.values()))
      
      // Auto-select first conversation if none selected
      if (!selectedConversation && conversations.length > 0) {
        setSelectedConversation(conversations[0].id)
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to fetch messages"
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (user) {
      fetchData()
    }
  }, [user])

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, selectedConversation])

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !project || !selectedConversation || sending) return

    setSending(true)
    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: project.id,
          content: newMessage.trim(),
          recipient_id: selectedConversation,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to send message")
      }

      setNewMessage("")
      await fetchData()
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive",
      })
    } finally {
      setSending(false)
    }
  }

  const handleDeleteMessage = async () => {
    if (!selectedMessage) return

    try {
      const response = await fetch(`/api/messages?messageId=${selectedMessage.id}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error("Failed to delete message")
      }

      toast({
        title: "Success",
        description: "Message deleted successfully",
      })

      setDeleteDialogOpen(false)
      setSelectedMessage(null)
      await fetchData()
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete message",
        variant: "destructive",
      })
    }
  }

  const handleMarkAsRead = async (messageId: string) => {
    try {
      await fetch("/api/messages", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messageId,
          is_read: true,
        }),
      })
      await fetchData()
    } catch (error) {
      // Silent fail
    }
  }

  const formatTimestamp = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (diffInSeconds < 60) return "just now"
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`
    return date.toLocaleDateString()
  }

  const currentConversation = conversations.find((c) => c.id === selectedConversation)
  const currentMessages = messages.filter(
    (m) =>
      (m.sender_id === user?.id && m.recipient_id === selectedConversation) ||
      (m.recipient_id === user?.id && m.sender_id === selectedConversation)
  )

  // Mark messages as read when conversation is selected
  useEffect(() => {
    if (selectedConversation && currentMessages.length > 0) {
      currentMessages.forEach((message) => {
        if (!message.is_read && message.recipient_id === user?.id) {
          handleMarkAsRead(message.id)
        }
      })
    }
  }, [selectedConversation, currentMessages])

  const filteredConversations = conversations.filter(
    (conv) =>
      conv.participant.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conv.participant.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conv.participant.email.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (!project) {
    return (
      <AuthGuard>
        <SidebarProvider>
          <div className="flex h-screen bg-gradient-to-br from-gray-50 to-green-50">
            <StudentSidebar />
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <MessageSquare className="h-20 w-20 text-gray-300 mx-auto mb-6" />
                <h3 className="text-2xl font-semibold text-gray-900 mb-3">No project found</h3>
                <p className="text-lg text-gray-600">You need to have a project assigned to send messages.</p>
              </div>
            </div>
          </div>
        </SidebarProvider>
      </AuthGuard>
    )
  }

  return (
    <AuthGuard>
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
                  <Dialog open={newMessageDialogOpen} onOpenChange={setNewMessageDialogOpen}>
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
                          Send a message to your supervisor
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-6">
                        <div>
                          <Label htmlFor="recipient" className="text-base font-semibold text-gray-700 mb-3 block">
                            To
                          </Label>
                          <Select
                            onValueChange={(value) => {
                              setSelectedConversation(value)
                              setNewMessageDialogOpen(false)
                            }}
                          >
                            <SelectTrigger className="h-12 text-base">
                              <SelectValue placeholder="Select recipient" />
                            </SelectTrigger>
                            <SelectContent>
                              {project.supervisor && (
                                <SelectItem value={project.supervisor_id}>
                                  {project.supervisor.first_name} {project.supervisor.last_name} (Supervisor)
                                </SelectItem>
                              )}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 overflow-hidden">
              {isLoading ? (
                <div className="flex items-center justify-center h-full">
                  <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                </div>
              ) : (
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
                      {filteredConversations.length === 0 ? (
                        <div className="p-6 text-center text-gray-500">
                          <p>No conversations found</p>
                        </div>
                      ) : (
                        filteredConversations.map((conversation) => (
                          <div
                            key={conversation.id}
                            className={`p-6 border-b border-green-100 cursor-pointer hover:bg-green-50/50 transition-colors ${
                              selectedConversation === conversation.id ? "bg-green-50 border-green-200" : ""
                            }`}
                            onClick={() => setSelectedConversation(conversation.id)}
                          >
                            <div className="flex items-center space-x-4">
                              <Avatar className="h-12 w-12">
                                <AvatarFallback className="text-base bg-green-100 text-green-700">
                                  {conversation.participant.first_name[0]}
                                  {conversation.participant.last_name[0]}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                  <h4 className="font-semibold text-lg text-gray-900 truncate">
                                    {conversation.participant.first_name} {conversation.participant.last_name}
                                  </h4>
                                  {conversation.lastMessage && (
                                    <span className="text-sm text-gray-500">
                                      {formatTimestamp(conversation.lastMessage.created_at)}
                                    </span>
                                  )}
                                </div>
                                <p className="text-base text-gray-600 truncate">
                                  {conversation.lastMessage?.content || "No messages yet"}
                                </p>
                              </div>
                              {conversation.unreadCount > 0 && (
                                <Badge className="bg-green-600 hover:bg-green-700 h-6 w-6 p-0 flex items-center justify-center text-sm">
                                  {conversation.unreadCount}
                                </Badge>
                              )}
                            </div>
                          </div>
                        ))
                      )}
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
                              <Avatar className="h-12 w-12">
                                <AvatarFallback className="text-base bg-green-100 text-green-700">
                                  {currentConversation.participant.first_name[0]}
                                  {currentConversation.participant.last_name[0]}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <h3 className="font-semibold text-xl text-gray-900">
                                  {currentConversation.participant.first_name} {currentConversation.participant.last_name}
                                </h3>
                                <p className="text-base text-gray-600">{currentConversation.participant.email}</p>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Messages */}
                        <div className="flex-1 overflow-auto p-6 space-y-6">
                          {currentMessages.length === 0 ? (
                            <div className="flex items-center justify-center h-full">
                              <div className="text-center">
                                <MessageSquare className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                                <p className="text-gray-600">No messages yet. Start the conversation!</p>
                              </div>
                            </div>
                          ) : (
                            <>
                              {currentMessages.map((message) => {
                                const isOwn = message.sender_id === user?.id
                                return (
                                  <div key={message.id} className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
                                    <div className={`max-w-xs lg:max-w-md ${isOwn ? "order-2" : "order-1"}`}>
                                      <div
                                        className={`p-4 rounded-lg ${
                                          isOwn
                                            ? "bg-green-600 text-white shadow-lg"
                                            : "bg-white border border-green-100 shadow-md"
                                        }`}
                                      >
                                        <p className="text-base whitespace-pre-wrap">{message.content}</p>
                                      </div>
                                      <div className={`flex items-center space-x-2 mt-2 ${isOwn ? "justify-end" : "justify-start"}`}>
                                        <p className="text-sm text-gray-500">{formatTimestamp(message.created_at)}</p>
                                        {isOwn && (
                                          <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                              <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                                <MoreHorizontal className="h-4 w-4" />
                                              </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                              <DropdownMenuItem
                                                onClick={() => {
                                                  setSelectedMessage(message)
                                                  setDeleteDialogOpen(true)
                                                }}
                                                className="text-red-600"
                                              >
                                                <Trash2 className="h-4 w-4 mr-2" />
                                                Delete
                                              </DropdownMenuItem>
                                            </DropdownMenuContent>
                                          </DropdownMenu>
                                        )}
                                      </div>
                                    </div>
                                    {!isOwn && (
                                      <Avatar className="h-10 w-10 order-1 mr-3">
                                        <AvatarFallback className="text-sm bg-green-100 text-green-700">
                                          {message.sender?.first_name[0]}
                                          {message.sender?.last_name[0]}
                                        </AvatarFallback>
                                      </Avatar>
                                    )}
                                  </div>
                                )
                              })}
                              <div ref={messagesEndRef} />
                            </>
                          )}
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
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" && !e.shiftKey) {
                                    e.preventDefault()
                                    handleSendMessage()
                                  }
                                }}
                                disabled={sending}
                              />
                            </div>
                            <Button
                              onClick={handleSendMessage}
                              disabled={sending || !newMessage.trim()}
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                            >
                              {sending ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Send className="h-4 w-4" />
                              )}
                            </Button>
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
              )}
            </main>
          </div>
        </div>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete this message. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteMessage} className="bg-red-600 hover:bg-red-700">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SidebarProvider>
    </AuthGuard>
  )
}

