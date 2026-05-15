import type { ReactNode } from 'react'
import { BottomNav } from '@/components/layout/BottomNav'
import { DesktopSidebar } from '@/components/layout/DesktopSidebar'
import { GlobalHeaderActions } from '@/components/layout/GlobalHeaderActions'

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-off-white text-charcoal md:bg-surface-2 lg:bg-surface-2">
      <DesktopSidebar />
      <div className="flex min-h-screen min-w-0 flex-col lg:ml-[260px] lg:h-dvh lg:min-h-0 lg:overflow-hidden">
        <div className="app-column relative lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overflow-x-hidden">
          <GlobalHeaderActions />
          <div className="relative z-10">{children}</div>
        </div>
        <BottomNav />
      </div>
    </div>
  )
}
