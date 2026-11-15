import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { BrandLogo } from './BrandLogo'
import {
  LayoutDashboard,
  CalendarDays,
  Link2,
  Clock,
  LogOut,
  ChevronsUpDown,
  Globe,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react'
import type { ReactNode } from 'react'

const navItems = [
  { label: 'Overview', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Meetings', path: '/meetings', icon: CalendarDays },
  { label: 'Meeting Types', path: '/events', icon: Link2 },
  { label: 'Availability', path: '/availability', icon: Clock },
]

export const AppLayout = ({ children }: { children: ReactNode }) => {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const accountMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setAccountMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  const handleLogout = async () => {
    setAccountMenuOpen(false)
    setMobileMenuOpen(false)
    await logout()
    navigate('/login')
  }

  if (!user) {
    return null
  }

  const initials = user.name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const isNavActive = (path: string) => {
    if (path === '/events') return location.pathname.startsWith('/events')
    return location.pathname === path
  }

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="space-y-0.5" aria-label="Primary navigation">
      {navItems.map((item) => {
        const Icon = item.icon
        const active = isNavActive(item.path)
        return (
          <Link
            key={item.path}
            to={item.path}
            onClick={onNavigate}
            className={`group flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors duration-150 ${
              active
                ? 'bg-[#eff6ff] text-[#2563eb]'
                : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100/80'
            }`}
          >
            <Icon
              className={`w-4 h-4 shrink-0 transition-colors duration-150 ${
                active ? 'text-[#2563eb]' : 'text-zinc-400 group-hover:text-zinc-600'
              }`}
            />
            <span>{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )

  return (
    <div className="min-h-screen w-full bg-[#f8f9fa] text-zinc-900 flex flex-col lg:flex-row">
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 lg:fixed lg:inset-y-0 bg-white border-r border-zinc-200 z-30">
        <div className="h-14 px-4 flex items-center border-b border-zinc-200/80">
          <Link to="/dashboard" className="focus-visible:outline-offset-2 rounded-md">
            <BrandLogo size="sm" />
          </Link>
        </div>

        <div className="flex-1 px-3 py-4 overflow-y-auto">
          <p className="px-2.5 mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            Workspace
          </p>
          {renderNavLinks()}
        </div>

        <div className="p-3 border-t border-zinc-200/80 relative" ref={accountMenuRef}>
          {accountMenuOpen && (
            <div className="absolute bottom-full left-3 right-3 mb-2 bg-white border border-zinc-200 rounded-lg shadow-lg py-1.5 z-40">
              <div className="px-3 py-2 border-b border-zinc-100">
                <p className="text-xs font-medium text-zinc-900 truncate">{user.name}</p>
                <p className="text-[11px] text-zinc-500 truncate">{user.email}</p>
              </div>
              <div className="px-3 py-2 border-b border-zinc-100 flex items-center gap-2 text-[11px] text-zinc-500">
                <Globe className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <span className="font-mono truncate">{user.timezone}</span>
              </div>
              <Link
                to="/availability"
                onClick={() => setAccountMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-xs text-zinc-700 hover:bg-zinc-50 transition-colors duration-150"
              >
                <Clock className="w-3.5 h-3.5 text-zinc-400" />
                <span>Availability &amp; Timezone</span>
              </Link>
              <Link
                to="/events"
                onClick={() => setAccountMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-xs text-zinc-700 hover:bg-zinc-50 transition-colors duration-150"
              >
                <ExternalLink className="w-3.5 h-3.5 text-zinc-400" />
                <span>Manage Booking Links</span>
              </Link>
              <div className="mt-1 pt-1 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50/70 transition-colors duration-150 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setAccountMenuOpen((prev) => !prev)}
            className="w-full flex items-center gap-2.5 p-2 rounded-md hover:bg-zinc-100/80 transition-colors duration-150 cursor-pointer text-left"
            aria-expanded={accountMenuOpen}
            aria-haspopup="menu"
          >
            <div className="w-8 h-8 rounded-md bg-zinc-900 text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
              {initials || 'BT'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-zinc-900 truncate">{user.name}</p>
              <p className="text-[11px] text-zinc-500 font-mono truncate">@{user.username}</p>
            </div>
            <ChevronsUpDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          </button>
        </div>
      </aside>

      <header className="lg:hidden bg-white border-b border-zinc-200 sticky top-0 z-30 h-14 px-4 flex items-center justify-between">
        <Link to="/dashboard">
          <BrandLogo size="sm" />
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="w-8 h-8 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 flex items-center justify-center text-zinc-700 cursor-pointer"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </header>


      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-zinc-950/35"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] bg-white h-full border-r border-zinc-200 flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b border-zinc-200">
              <BrandLogo size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="w-7 h-7 rounded-md text-zinc-500 hover:bg-zinc-100 flex items-center justify-center cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 px-3 py-4 overflow-y-auto">
              {renderNavLinks(() => setMobileMenuOpen(false))}
            </div>
            <div className="p-4 border-t border-zinc-200 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-md bg-zinc-900 text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                  {initials || 'BT'}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-zinc-900 truncate">{user.name}</p>
                  <p className="text-[11px] text-zinc-500 font-mono truncate">@{user.username}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-red-50 hover:border-red-200 text-zinc-700 hover:text-red-700 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 lg:pl-60 min-w-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </div>
      </main>
    </div>
  )
}
