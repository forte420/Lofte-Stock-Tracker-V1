import { Nav } from '@/components/nav'
import { MobileNav } from '@/components/mobile-nav'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-full min-h-screen">
      {/* Sidebar — desktop only */}
      <aside className="hidden md:flex w-56 shrink-0 border-r flex-col">
        <Nav />
      </aside>
      {/* Main content */}
      <main className="flex-1 overflow-y-auto pb-16 md:pb-0">
        {children}
      </main>
      {/* Bottom nav — mobile only */}
      <MobileNav />
    </div>
  )
}
