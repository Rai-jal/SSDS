import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { SupervisorSidebar } from "@/components/supervisor-sidebar"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export default function SupervisorNotificationsLoading() {
  return (
    <SidebarProvider>
      <SupervisorSidebar />
      <SidebarInset>
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-green-50/30">
          <div className="flex-1 space-y-8 p-6 md:p-10">
            {/* Header Section */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
              <div className="space-y-2">
                <Skeleton className="h-10 w-64 bg-gray-200" />
                <Skeleton className="h-6 w-96 bg-gray-200" />
              </div>
              <div className="flex items-center space-x-4">
                <Skeleton className="h-8 w-24 bg-gray-200" />
                <Skeleton className="h-10 w-36 bg-gray-200" />
              </div>
            </div>

            {/* Search and Filter */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
              <Skeleton className="h-12 w-full max-w-md bg-gray-200" />
              <Skeleton className="h-12 w-24 bg-gray-200" />
            </div>

            {/* Tabs */}
            <div className="space-y-6">
              <Skeleton className="h-12 w-full lg:w-96 bg-gray-200" />

              <div className="space-y-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Card key={i} className="border-0 shadow-md bg-white">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-4 flex-1">
                          <Skeleton className="h-14 w-14 rounded-xl bg-gray-200" />
                          <div className="flex-1 space-y-3">
                            <div className="flex items-center space-x-3">
                              <Skeleton className="h-6 w-48 bg-gray-200" />
                              <Skeleton className="h-5 w-16 bg-gray-200" />
                              <Skeleton className="h-3 w-3 rounded-full bg-gray-200" />
                            </div>
                            <Skeleton className="h-5 w-full bg-gray-200" />
                            <Skeleton className="h-5 w-3/4 bg-gray-200" />
                            <div className="flex items-center space-x-6">
                              <Skeleton className="h-4 w-20 bg-gray-200" />
                              <Skeleton className="h-4 w-24 bg-gray-200" />
                            </div>
                          </div>
                        </div>
                        <Skeleton className="h-8 w-8 bg-gray-200" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
