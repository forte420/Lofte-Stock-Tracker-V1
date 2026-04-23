'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { LayoutDashboard, ShoppingCart, PackagePlus, ArrowLeftRight, History, Settings, LogOut, SlidersHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { Button } from './ui/button'

const links = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/sale', label: 'Log Sale', icon: ShoppingCart },
  { href: '/intake', label: 'Stock Intake', icon: PackagePlus },
  { href: '/transfer', label: 'Transfer', icon: ArrowLeftRight },
  { href: '/adjust', label: 'Adjust', icon: SlidersHorizontal },
  { href: '/history', label: 'History', icon: History },
  { href: '/settings', label: 'Settings', icon: Settings },
]

export function Nav() {
  const pathname = usePathname()
  const router = useRouter()

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <nav className="flex flex-col h-full">
      <div className="p-4 border-b">
        <p className="font-semibold text-sm tracking-tight">LØFTE Stock Tracker</p>
      </div>
      <div className="flex-1 p-2 space-y-1">
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
              pathname === href
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </Link>
        ))}
      </div>
      <div className="p-2 border-t">
        <Button variant="ghost" size="sm" className="w-full justify-start gap-3 text-muted-foreground" onClick={signOut}>
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </div>
    </nav>
  )
}
