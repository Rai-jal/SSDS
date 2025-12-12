"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Brain,
  Send,
  FileText,
  Search,
  BookOpen,
  Lightbulb,
  CheckCircle,
  Copy,
  RefreshCw,
  Sparkles,
  MessageSquare,
  TrendingUp,
} from "lucide-react"
import { StudentSidebar } from "@/components/student-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"

export default function StudentAIAssistant() {
  const [currentQuery, setCurrentQuery] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [chatHistory, setChatHistory] = useState([
    {
      id: 1,
      type: "ai",
      content:
        "Hello! I'm your AI research assistant. I can help you with writing, research, citations, and methodology questions. How can I assist you today?",
      timestamp: "10:00 AM",
    },
    {
      id: 2,
      type: "user",
      content: "Can you help me improve the introduction of my methodology chapter?",
      timestamp: "10:05 AM",
    },
    {
      id: 3,
      type: "ai",
      content:
        "I'd be happy to help you improve your methodology introduction! Here are some key elements to include:\n\n1. **Research Design Overview**: Briefly state your overall approach (quantitative, qualitative, or mixed methods)\n2. **Justification**: Explain why this methodology is appropriate for your research questions\n3. **Structure Preview**: Outline what will be covered in the chapter\n\nWould you like me to review your current draft or help you write a new introduction?",
      timestamp: "10:06 AM",
    },
  ])

  const quickActions = [
    {
      title: "Grammar Check",
      description: "Check grammar and style in your text",
      icon: CheckCircle,
      action: "grammar",
    },
    {
      title: "Citation Help",
      description: "Generate citations in APA/IEEE format",
      icon: BookOpen,
      action: "citation",
    },
    {
      title: "Research Ideas",
      description: "Get suggestions for research directions",
      icon: Lightbulb,
      action: "research",
    },
    {
      title: "Writing Tips",
      description: "Improve your academic writing",
      icon: FileText,
      action: "writing",
    },
  ]

  const templates = [
    {
      title: "Literature Review Structure",
      description: "Template for organizing your literature review",
      content:
        "# Literature Review Structure\n\n## 1. Introduction\n- Define key concepts\n- Outline scope and objectives\n\n## 2. Thematic Organization\n- Group studies by themes\n- Compare and contrast findings\n\n## 3. Critical Analysis\n- Identify gaps in research\n- Evaluate methodologies\n\n## 4. Synthesis\n- Draw connections between studies\n- Present your unique perspective",
    },
    {
      title: "Methodology Framework",
      description: "Framework for writing methodology chapter",
      content:
        "# Methodology Framework\n\n## 1. Research Philosophy\n- Ontological position\n- Epistemological stance\n\n## 2. Research Design\n- Overall approach\n- Justification for chosen methods\n\n## 3. Data Collection\n- Sampling strategy\n- Data collection procedures\n\n## 4. Data Analysis\n- Analysis techniques\n- Validation methods",
    },
    {
      title: "Results Presentation",
      description: "Structure for presenting research results",
      content:
        "# Results Presentation\n\n## 1. Overview\n- Summary of key findings\n- Organization of results\n\n## 2. Quantitative Results\n- Statistical analysis\n- Tables and figures\n\n## 3. Qualitative Results\n- Thematic analysis\n- Supporting quotes\n\n## 4. Integration\n- Combined interpretation\n- Addressing research questions",
    },
  ]

  const handleSendMessage = async () => {
    if (!currentQuery.trim()) return

    setIsLoading(true)
    const newUserMessage = {
      id: chatHistory.length + 1,
      type: "user" as const,
      content: currentQuery,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    }

    setChatHistory((prev) => [...prev, newUserMessage])
    setCurrentQuery("")

    // Simulate AI response
    setTimeout(() => {
      const aiResponse = {
        id: chatHistory.length + 2,
        type: "ai" as const,
        content:
          "I understand you're looking for help with that topic. Let me provide you with some detailed guidance and suggestions based on current best practices in academic research...",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      }
      setChatHistory((prev) => [...prev, aiResponse])
      setIsLoading(false)
    }, 2000)
  }

  const handleQuickAction = (action: string) => {
    const actionMessages = {
      grammar: "Please paste your text here and I'll check it for grammar, style, and clarity issues.",
      citation:
        "I can help you generate citations. Please provide the source details (author, title, year, etc.) and specify the format you need (APA, IEEE, MLA, etc.).",
      research:
        "What's your research topic? I can suggest related areas to explore, recent developments, and potential research gaps.",
      writing:
        "What aspect of academic writing would you like help with? Structure, clarity, argumentation, or something else?",
    }

    const newMessage = {
      id: chatHistory.length + 1,
      type: "ai" as const,
      content: actionMessages[action as keyof typeof actionMessages] || "How can I help you with that?",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    }

    setChatHistory((prev) => [...prev, newMessage])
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
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">AI Assistant</h1>
                  <p className="text-lg text-gray-600">Your intelligent research and writing companion</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <Badge variant="secondary" className="bg-green-100 text-green-800 px-4 py-2 text-base font-semibold">
                  <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                  Online
                </Badge>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-hidden">
            <Tabs defaultValue="chat" className="h-full flex flex-col">
              <div className="px-6 py-4 bg-white/80 backdrop-blur-sm border-b border-green-100">
                <TabsList className="grid w-full grid-cols-3 bg-white shadow-lg border-green-100">
                  <TabsTrigger
                    value="chat"
                    className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                  >
                    AI Chat
                  </TabsTrigger>
                  <TabsTrigger
                    value="tools"
                    className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                  >
                    Writing Tools
                  </TabsTrigger>
                  <TabsTrigger
                    value="templates"
                    className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-base font-semibold py-3"
                  >
                    Templates
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="chat" className="flex-1 flex flex-col m-0">
                <div className="flex-1 flex">
                  {/* Chat Area */}
                  <div className="flex-1 flex flex-col">
                    {/* Messages */}
                    <ScrollArea className="flex-1 p-6">
                      <div className="space-y-6 max-w-4xl mx-auto">
                        {chatHistory.map((message) => (
                          <div
                            key={message.id}
                            className={`flex ${message.type === "user" ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`flex items-start space-x-4 max-w-xs sm:max-w-md lg:max-w-lg ${message.type === "user" ? "flex-row-reverse space-x-reverse" : ""}`}
                            >
                              <Avatar className="h-10 w-10 flex-shrink-0">
                                {message.type === "ai" ? (
                                  <>
                                    <AvatarImage src="/placeholder.svg?height=40&width=40" />
                                    <AvatarFallback className="bg-green-100 text-green-600">
                                      <Brain className="h-5 w-5" />
                                    </AvatarFallback>
                                  </>
                                ) : (
                                  <>
                                    <AvatarImage src="/placeholder.svg?height=40&width=40" />
                                    <AvatarFallback>AS</AvatarFallback>
                                  </>
                                )}
                              </Avatar>
                              <div
                                className={`rounded-lg p-4 shadow-lg ${message.type === "user" ? "bg-green-600 text-white" : "bg-white border border-green-100"}`}
                              >
                                <p className="text-base whitespace-pre-wrap">{message.content}</p>
                                <p
                                  className={`text-sm mt-3 ${message.type === "user" ? "text-green-100" : "text-gray-500"}`}
                                >
                                  {message.timestamp}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                        {isLoading && (
                          <div className="flex justify-start">
                            <div className="flex items-start space-x-4">
                              <Avatar className="h-10 w-10">
                                <AvatarFallback className="bg-green-100 text-green-600">
                                  <Brain className="h-5 w-5" />
                                </AvatarFallback>
                              </Avatar>
                              <div className="bg-white border border-green-100 rounded-lg p-4 shadow-lg">
                                <div className="flex items-center space-x-3">
                                  <RefreshCw className="h-5 w-5 animate-spin text-green-600" />
                                  <span className="text-base text-gray-600">AI is thinking...</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </ScrollArea>

                    {/* Input Area */}
                    <div className="border-t border-green-100 bg-white/80 backdrop-blur-sm p-6">
                      <div className="max-w-4xl mx-auto">
                        <div className="flex items-end space-x-4">
                          <div className="flex-1">
                            <Textarea
                              placeholder="Ask me anything about your research, writing, or methodology..."
                              value={currentQuery}
                              onChange={(e) => setCurrentQuery(e.target.value)}
                              rows={3}
                              className="resize-none text-base"
                              onKeyPress={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                  e.preventDefault()
                                  handleSendMessage()
                                }
                              }}
                            />
                          </div>
                          <Button
                            onClick={handleSendMessage}
                            disabled={isLoading || !currentQuery.trim()}
                            className="bg-green-600 hover:bg-green-700 px-6 py-3"
                          >
                            <Send className="h-5 w-5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Actions Sidebar */}
                  <div className="w-96 border-l border-green-100 bg-white/80 backdrop-blur-sm p-6 hidden lg:block">
                    <h3 className="font-bold text-xl text-gray-900 mb-6">Quick Actions</h3>
                    <div className="space-y-4">
                      {quickActions.map((action, index) => (
                        <Button
                          key={index}
                          variant="outline"
                          className="w-full justify-start h-auto p-4 hover:bg-green-50 hover:border-green-200"
                          onClick={() => handleQuickAction(action.action)}
                        >
                          <action.icon className="h-5 w-5 mr-4 flex-shrink-0 text-green-600" />
                          <div className="text-left">
                            <div className="font-semibold text-base text-gray-900">{action.title}</div>
                            <div className="text-sm text-gray-600">{action.description}</div>
                          </div>
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="tools" className="flex-1 p-6 overflow-auto">
                <div className="max-w-6xl mx-auto">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                      <CardHeader>
                        <CardTitle className="flex items-center text-xl font-bold text-gray-900">
                          <CheckCircle className="h-6 w-6 mr-3 text-green-600" />
                          Grammar & Style Checker
                        </CardTitle>
                        <CardDescription className="text-base text-gray-600">
                          Check your text for grammar, style, and clarity issues
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <Textarea placeholder="Paste your text here..." rows={4} className="mb-6 text-base" />
                        <Button className="w-full bg-green-600 hover:bg-green-700 py-3 text-base font-semibold">
                          <Search className="h-5 w-5 mr-2" />
                          Check Text
                        </Button>
                      </CardContent>
                    </Card>

                    <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                      <CardHeader>
                        <CardTitle className="flex items-center text-xl font-bold text-gray-900">
                          <BookOpen className="h-6 w-6 mr-3 text-blue-600" />
                          Citation Generator
                        </CardTitle>
                        <CardDescription className="text-base text-gray-600">
                          Generate citations in APA, IEEE, or MLA format
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          <Input placeholder="Author name" className="h-12 text-base" />
                          <Input placeholder="Title" className="h-12 text-base" />
                          <Input placeholder="Year" className="h-12 text-base" />
                          <Button className="w-full bg-green-600 hover:bg-green-700 py-3 text-base font-semibold">
                            <FileText className="h-5 w-5 mr-2" />
                            Generate Citation
                          </Button>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                      <CardHeader>
                        <CardTitle className="flex items-center text-xl font-bold text-gray-900">
                          <TrendingUp className="h-6 w-6 mr-3 text-purple-600" />
                          Readability Analyzer
                        </CardTitle>
                        <CardDescription className="text-base text-gray-600">
                          Analyze text readability and complexity
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <Textarea placeholder="Enter text to analyze..." rows={4} className="mb-6 text-base" />
                        <Button className="w-full bg-green-600 hover:bg-green-700 py-3 text-base font-semibold">
                          <TrendingUp className="h-5 w-5 mr-2" />
                          Analyze Text
                        </Button>
                      </CardContent>
                    </Card>

                    <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                      <CardHeader>
                        <CardTitle className="flex items-center text-xl font-bold text-gray-900">
                          <Lightbulb className="h-6 w-6 mr-3 text-yellow-600" />
                          Research Suggestions
                        </CardTitle>
                        <CardDescription className="text-base text-gray-600">
                          Get AI-powered research direction suggestions
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <Input placeholder="Enter your research topic..." className="mb-6 h-12 text-base" />
                        <Button className="w-full bg-green-600 hover:bg-green-700 py-3 text-base font-semibold">
                          <Lightbulb className="h-5 w-5 mr-2" />
                          Get Suggestions
                        </Button>
                      </CardContent>
                    </Card>

                    <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                      <CardHeader>
                        <CardTitle className="flex items-center text-xl font-bold text-gray-900">
                          <Sparkles className="h-6 w-6 mr-3 text-pink-600" />
                          Text Summarizer
                        </CardTitle>
                        <CardDescription className="text-base text-gray-600">
                          Summarize long texts and research papers
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <Textarea placeholder="Paste text to summarize..." rows={4} className="mb-6 text-base" />
                        <Button className="w-full bg-green-600 hover:bg-green-700 py-3 text-base font-semibold">
                          <Sparkles className="h-5 w-5 mr-2" />
                          Summarize
                        </Button>
                      </CardContent>
                    </Card>

                    <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200">
                      <CardHeader>
                        <CardTitle className="flex items-center text-xl font-bold text-gray-900">
                          <MessageSquare className="h-6 w-6 mr-3 text-indigo-600" />
                          Paraphrasing Tool
                        </CardTitle>
                        <CardDescription className="text-base text-gray-600">
                          Rephrase text while maintaining meaning
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <Textarea placeholder="Enter text to paraphrase..." rows={4} className="mb-6 text-base" />
                        <Button className="w-full bg-green-600 hover:bg-green-700 py-3 text-base font-semibold">
                          <MessageSquare className="h-5 w-5 mr-2" />
                          Paraphrase
                        </Button>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="templates" className="flex-1 p-6 overflow-auto">
                <div className="max-w-4xl mx-auto">
                  <div className="space-y-8">
                    {templates.map((template, index) => (
                      <Card
                        key={index}
                        className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-all duration-200"
                      >
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <div>
                              <CardTitle className="text-2xl font-bold text-gray-900">{template.title}</CardTitle>
                              <CardDescription className="text-lg text-gray-600">
                                {template.description}
                              </CardDescription>
                            </div>
                            <Button variant="outline" size="sm" className="hover:bg-green-50 hover:border-green-200">
                              <Copy className="h-4 w-4 mr-2" />
                              Copy
                            </Button>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="bg-green-50 rounded-lg p-6">
                            <pre className="text-base whitespace-pre-wrap text-gray-700">{template.content}</pre>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
}
