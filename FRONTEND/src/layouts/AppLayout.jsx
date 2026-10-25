import { ServerCrash } from 'lucide-react'
import { Outlet } from 'react-router-dom'
import AppSidebar from '@/components/app/AppSidebar'
import ClusterStatus from '@/components/app/ClusterStatus'
import Loading from '@/components/Loading'
import ModeToggle from '@/components/theme/ModeToggle'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Separator } from '@/components/ui/separator'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { Skeleton } from '@/components/ui/skeleton'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ClusterProvider } from '@/context/ClusterProvider'
import { useAuth } from '@/hooks/useAuth'
import { useCluster } from '@/hooks/useCluster'
import { cn } from '@/lib/utils'

function ConnectionError({ error, onRetry }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ServerCrash />
        </EmptyMedia>
        <EmptyTitle>Brak połączenia z koordynatorem</EmptyTitle>
        <EmptyDescription>{error.message} Sprawdź, czy koordynator działa, i spróbuj ponownie.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={onRetry}>Spróbuj ponownie</Button>
      </EmptyContent>
    </Empty>
  )
}

function ContentSkeleton() {
  const { isAdmin } = useAuth()

  return (
    <Loading>
      <Skeleton className="h-8 w-56 max-w-full sm:h-9" />
      <div className="mt-1 flex h-6 items-center">
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Card key={index}>
            <CardHeader>
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-20" />
            </CardHeader>
            <CardContent className="space-y-2">
              <Skeleton className="h-2.5 w-24" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-20" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="mt-8 space-y-3">
        <Skeleton className="h-6 w-36" />
        {['w-2/3', 'w-1/2'].map((width) => (
          <div key={width} className="flex items-center gap-2 rounded-lg border px-2.5 py-2.5">
            <Skeleton className="size-4 shrink-0 rounded-full" />
            <Skeleton className={cn('h-4', width)} />
          </div>
        ))}
      </div>
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {Array.from({ length: isAdmin ? 2 : 1 }, (_, index) => (
          <Card key={index}>
            <CardHeader>
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-48" />
            </CardHeader>
            <CardContent className="-my-2 divide-y">
              {['w-3/4', 'w-1/2', 'w-2/3'].map((width) => (
                <div key={width} className="py-3">
                  <Skeleton className={cn('h-4', width)} />
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </Loading>
  )
}

function Content() {
  const { data, error, loading, reload } = useCluster()

  if (loading && !data) return <ContentSkeleton />
  // bez danych klastra nie ma sensu pokazywać stron; przy chwilowym błędzie odświeżania zostają stare dane
  if (error && !data) return <ConnectionError error={error} onRetry={reload} />
  return <Outlet />
}

export default function AppLayout() {
  return (
    <ClusterProvider>
      <TooltipProvider delayDuration={300}>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset className="min-w-0">
          <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur">
            <SidebarTrigger className="-ml-1" aria-label="Pokaż lub ukryj menu" />
            <Separator orientation="vertical" className="mr-1 h-4" />
            <div className="min-w-0 flex-1">
              <ClusterStatus />
            </div>
            <ModeToggle />
          </header>
          <main className="mx-auto w-full max-w-6xl min-w-0 px-4 py-6 md:py-8">
            <Content />
          </main>
        </SidebarInset>
      </SidebarProvider>
      </TooltipProvider>
    </ClusterProvider>
  )
}
