import { Outlet } from 'react-router-dom'
import AppSidebar from '@/components/app/AppSidebar'
import ModeToggle from '@/components/theme/ModeToggle'
import { Separator } from '@/components/ui/separator'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { APP_NAME } from '@/config'

export default function AppLayout() {
  return (
    <TooltipProvider delayDuration={300}>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset className="min-w-0">
          <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur">
            <SidebarTrigger className="-ml-1" aria-label="Pokaż lub ukryj menu" />
            <Separator orientation="vertical" className="mr-1 h-4" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-muted-foreground">
                {APP_NAME} · {window.location.hostname}
              </p>
            </div>
            <ModeToggle />
          </header>
          <main className="mx-auto w-full max-w-6xl min-w-0 px-4 py-6 md:py-8">
            <Outlet />
          </main>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
