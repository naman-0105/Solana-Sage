import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { BrandLogo } from '../components/BrandLogo'
import {
  ArrowRight,
  CalendarCheck,
  Check,
  Globe,
  Link2,
  Mail,
  Menu,
  Sliders,
  X,
} from 'lucide-react'

const CALENDAR_CELLS: Array<{
  day: number | null
  state?: 'selected' | 'available' | 'muted' | 'dot'
}> = [
  { day: null },
  { day: null },
  { day: 1, state: 'muted' },
  { day: 2 },
  { day: 3 },
  { day: 4, state: 'muted' },
  { day: 5, state: 'muted' },
  { day: 6 },
  { day: 7, state: 'available' },
  { day: 8 },
  { day: 9, state: 'dot' },
  { day: 10 },
  { day: 11, state: 'muted' },
  { day: 12, state: 'muted' },
  { day: 13 },
  { day: 14, state: 'selected' },
  { day: 15, state: 'available' },
  { day: 16 },
  { day: 17, state: 'dot' },
  { day: 18, state: 'muted' },
  { day: 19, state: 'muted' },
  { day: 20 },
  { day: 21 },
  { day: 22, state: 'available' },
  { day: 23 },
  { day: 24 },
  { day: 25, state: 'muted' },
  { day: 26, state: 'muted' },
  { day: 27 },
  { day: 28, state: 'dot' },
  { day: 29 },
  { day: 30 },
  { day: null },
  { day: null },
  { day: null },
]

export const Landing = () => {
  const { user } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-zinc-900 flex flex-col font-sans">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-[2px] border-b border-zinc-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link to="/" className="inline-flex items-center rounded-md">
              <BrandLogo size="sm" />
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-zinc-600">
              <a
                href="#features"
                className="hover:text-zinc-950 transition-colors duration-150"
              >
                Features
              </a>
              <a
                href="#how-it-works"
                className="hover:text-zinc-950 transition-colors duration-150"
              >
                How it works
              </a>
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-2.5">
            {user ? (
              <Link
                to="/dashboard"
                className="h-8.5 px-3.5 rounded-md bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="h-8.5 px-3 text-xs font-medium text-zinc-700 hover:text-zinc-950 transition-colors duration-150 inline-flex items-center"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="h-8.5 px-3.5 rounded-md bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150"
                >
                  <span>Get started</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden w-8 h-8 rounded-md border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 flex items-center justify-center transition-colors duration-150 cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-zinc-200 bg-white px-4 py-3 space-y-2">
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-2.5 py-2 rounded-md text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-2.5 py-2 rounded-md text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              How it works
            </a>
            <div className="pt-2 border-t border-zinc-100 flex flex-col gap-2">
              {user ? (
                <Link
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full h-9 rounded-md bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"
                >
                  <span>Open Dashboard</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full h-9 rounded-md border border-zinc-200 bg-white text-zinc-700 text-xs font-medium inline-flex items-center justify-center hover:bg-zinc-50"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full h-9 rounded-md bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"
                  >
                    <span>Get started</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <section className="bg-white border-b border-zinc-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-24">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="text-xs font-medium text-[#2563eb] tracking-tight">
                Meetings, made simple.
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-semibold tracking-tight text-zinc-950 leading-[1.07] max-w-2xl">
                Scheduling built for clarity, not back-and-forth emails.
              </h1>

              <p className="text-base sm:text-lg text-zinc-600 leading-relaxed max-w-xl">
                Define your weekly availability once, create dedicated meeting links for every conversation, and let guests pick an open time that fits your calendar.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-2">
                <Link
                  to={user ? '/dashboard' : '/register'}
                  className="h-10 px-5 rounded-md bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors duration-150"
                >
                  <span>{user ? 'Open BookTime Dashboard' : 'Get started'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>

                <a
                  href="#how-it-works"
                  className="h-10 px-5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 hover:border-zinc-300 text-zinc-800 text-xs font-medium inline-flex items-center justify-center transition-colors duration-150"
                >
                  See how it works
                </a>
              </div>

              <div className="pt-6 border-t border-zinc-200/80 grid grid-cols-1 sm:grid-cols-3 gap-5 max-w-xl">
                <div>
                  <p className="text-xs font-semibold text-zinc-900">Availability first</p>
                  <p className="text-[11px] text-zinc-500 mt-1 leading-relaxed">
                    Weekly hours, breaks, and date overrides.
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-900">Zero conflicts</p>
                  <p className="text-[11px] text-zinc-500 mt-1 leading-relaxed">
                    Buffers, notices, and daily meeting limits.
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-900">Timezone safe</p>
                  <p className="text-[11px] text-zinc-500 mt-1 leading-relaxed">
                    Stored in UTC, shown in your timezone.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="relative w-full max-w-[360px] pt-5 pb-7 px-3 sm:px-4">
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 bottom-3 rounded-xl border border-zinc-200/80 bg-[#f8f9fa]"
                  style={{
                    backgroundImage: 'radial-gradient(#d4d4d8 0.75px, transparent 0.75px)',
                    backgroundSize: '14px 14px',
                  }}
                />

                <svg
                  aria-hidden="true"
                  className="absolute -top-2.5 right-5 w-14 h-14 bg-white rounded-full border border-zinc-200 p-2 shadow-xs z-10"
                  viewBox="0 0 40 40"
                  fill="none"
                >
                  <circle cx="20" cy="20" r="15" stroke="#e4e4e7" strokeWidth="1.5" />
                  <path
                    d="M20 5 A15 15 0 0 1 35 20"
                    stroke="#2563eb"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <line x1="20" y1="20" x2="20" y2="11.5" stroke="#18181b" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="20" y1="20" x2="27" y2="20" stroke="#2563eb" strokeWidth="1.5" strokeLinecap="round" />
                  <circle cx="20" cy="20" r="1.75" fill="#18181b" />
                </svg>

                <div className="relative z-0 bg-white border border-zinc-200 rounded-lg p-5 shadow-xs">
                  <div className="flex items-center justify-between pb-3.5 mb-3.5 border-b border-zinc-100">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#2563eb]" />
                      <span className="text-xs font-semibold tracking-tight text-zinc-900">
                        Calendar
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-200" />
                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-200" />
                      <span className="w-4 h-1.5 rounded-full bg-[#bfdbfe]" />
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-1 mb-2 text-center">
                    {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                      <span
                        key={i}
                        className="text-[10px] font-mono font-medium text-zinc-400"
                      >
                        {d}
                      </span>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1.5 text-center">
                    {CALENDAR_CELLS.map((cell, idx) => {
                      if (cell.day === null) {
                        return <span key={idx} className="h-8" />
                      }

                      const isSelected = cell.state === 'selected'
                      const isAvailable = cell.state === 'available'
                      const isMuted = cell.state === 'muted'
                      const hasDot = cell.state === 'dot'

                      return (
                        <div
                          key={idx}
                          className={`relative h-8 rounded-md text-[11px] font-mono tabular-nums flex items-center justify-center ${
                            isSelected
                              ? 'bg-[#2563eb] text-white font-semibold'
                              : isAvailable
                              ? 'bg-[#eff6ff] text-[#2563eb] border border-[#bfdbfe] font-medium'
                              : isMuted
                              ? 'text-zinc-300'
                              : 'text-zinc-700'
                          }`}
                        >
                          {cell.day}
                          {hasDot && (
                            <span className="absolute bottom-1 w-1 h-1 rounded-full bg-[#2563eb]/60" />
                          )}
                        </div>
                      )
                    })}
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-zinc-100 flex items-center justify-between text-[10px] font-mono text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-[2px] bg-[#2563eb]" />
                      <span>Booked</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-[2px] bg-[#eff6ff] border border-[#bfdbfe]" />
                      <span>Open</span>
                    </span>
                  </div>
                </div>

                <div className="relative sm:absolute sm:bottom-0 sm:-left-4 z-10 mt-3 sm:mt-0 inline-flex items-center gap-2.5 bg-white border border-zinc-200 rounded-lg px-3.5 py-2.5 shadow-sm">
                  <span className="w-7 h-7 rounded-md bg-[#eff6ff] border border-[#bfdbfe] flex items-center justify-center text-[#2563eb] shrink-0">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-[11px] font-semibold text-zinc-900">Meeting confirmed</p>
                    <p className="text-[10px] font-mono text-zinc-500 mt-0.5 tabular-nums">
                      Tue · 10:30 AM
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="py-16 sm:py-20 bg-[#f8f9fa] border-b border-zinc-200 scroll-mt-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl mb-10">
            <p className="text-xs font-mono font-medium uppercase tracking-wider text-[#2563eb] mb-2">
              Features
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950">
              Everything needed to run a predictable calendar.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-lg p-6 flex flex-col justify-between gap-6">
              <div>
                <div className="w-8 h-8 rounded-md bg-[#eff6ff] border border-[#bfdbfe] flex items-center justify-center text-[#2563eb] mb-4">
                  <Sliders className="w-4 h-4" />
                </div>
                <h3 className="text-base font-semibold text-zinc-950">
                  Availability rules that protect your focus
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed mt-1.5 max-w-lg">
                  Configure working days, multiple daily intervals, date-specific overrides, buffer times, minimum notice, and daily meeting limits so you never get double-booked or surprised by last-minute meetings.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-4 border-t border-zinc-100">
                {[
                  { label: 'Split hours', value: 'Per day' },
                  { label: 'Overrides', value: 'Date-specific' },
                  { label: 'Buffers', value: 'Before & after' },
                  { label: 'Limits', value: 'Daily cap' },
                ].map((item) => (
                  <div key={item.label} className="bg-zinc-50 border border-zinc-200/80 rounded-md p-2.5">
                    <p className="text-[10px] text-zinc-500">{item.label}</p>
                    <p className="text-xs font-medium text-zinc-900 mt-0.5">{item.value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="flex-1 bg-white border border-zinc-200 rounded-lg p-6">
                <div className="w-8 h-8 rounded-md bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-700 mb-4">
                  <Link2 className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-zinc-950">
                  Dedicated meeting links
                </h3>
                <p className="text-xs text-zinc-600 leading-relaxed mt-1.5">
                  Create separate links for intro calls, interviews, or client check-ins—each with its own duration, location, custom guest questions, and active toggle.
                </p>
              </div>

              <div className="flex-1 bg-white border border-zinc-200 rounded-lg p-6">
                <div className="w-8 h-8 rounded-md bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-700 mb-4">
                  <CalendarCheck className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-zinc-950">
                  Self-service meeting management
                </h3>
                <p className="text-xs text-zinc-600 leading-relaxed mt-1.5">
                  Both hosts and guests can review, reschedule, or cancel meetings anytime with immediate confirmation emails and Google Calendar links.
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-lg p-6 flex items-start gap-4">
              <div className="w-8 h-8 rounded-md bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-700 shrink-0">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-zinc-950">Timezone-accurate by default</h3>
                <p className="text-xs text-zinc-600 leading-relaxed mt-1">
                  Every meeting is stored in UTC and displayed in your configured timezone without manual conversion.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-lg p-6 flex items-start gap-4">
              <div className="w-8 h-8 rounded-md bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-700 shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-zinc-950">Reliable confirmations &amp; calendar links</h3>
                <p className="text-xs text-zinc-600 leading-relaxed mt-1">
                  Every booking, reschedule, and cancellation triggers automated emails for both host and guest with one-click Google Calendar invites and custom response notes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-16 sm:py-20 bg-white border-b border-zinc-200 scroll-mt-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12">
            <div className="lg:col-span-4">
              <p className="text-xs font-mono font-medium uppercase tracking-wider text-[#2563eb] mb-2">
                How it works
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950">
                From signup to booked meetings in minutes.
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed mt-3">
                New hosts set their availability first so every link is ready to accept conflict-free bookings right away.
              </p>
            </div>

            <div className="lg:col-span-8 divide-y divide-zinc-200 border-t border-b border-zinc-200">
              {[
                {
                  step: '01',
                  title: 'Configure your availability',
                  description:
                    'Pick your timezone, enable the days you take meetings, and define exact start and end windows with optional breaks or date overrides.',
                },
                {
                  step: '02',
                  title: 'Create and share a meeting link',
                  description:
                    'Set a title, duration, location, and optional guest questions. Share your personal BookTime URL in an email, message, or website.',
                },
                {
                  step: '03',
                  title: 'Keep every meeting organized',
                  description:
                    'Guests pick from your real-time open slots without needing an account. Track upcoming, past, and cancelled meetings from your workspace.',
                },
              ].map((item) => (
                <div key={item.step} className="py-6 grid sm:grid-cols-12 gap-3 sm:gap-6 items-baseline">
                  <span className="sm:col-span-2 text-xs font-mono font-semibold text-[#2563eb] tabular-nums">
                    {item.step}
                  </span>
                  <div className="sm:col-span-10">
                    <h3 className="text-sm font-semibold text-zinc-950">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed mt-1.5">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16 bg-[#f8f9fa] border-b border-zinc-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-950">
              Ready to simplify how people book time with you?
            </h2>
            <p className="text-sm text-zinc-600 mt-1">
              Create your BookTime account, set your hours, and share your first link.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {!user && (
              <Link
                to="/login"
                className="h-9.5 px-4 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium inline-flex items-center justify-center transition-colors duration-150"
              >
                Log in
              </Link>
            )}
            <Link
              to={user ? '/dashboard' : '/register'}
              className="h-9.5 px-5 rounded-md bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors duration-150"
            >
              <span>{user ? 'Open Dashboard' : 'Get started'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="bg-white py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <Link to="/" className="inline-flex items-center">
            <BrandLogo size="sm" showTagline />
          </Link>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-zinc-600">
            <a href="#features" className="hover:text-zinc-950 transition-colors duration-150">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-zinc-950 transition-colors duration-150">
              How it works
            </a>
            <Link to="/login" className="hover:text-zinc-950 transition-colors duration-150">
              Log in
            </Link>
            <Link to="/register" className="hover:text-zinc-950 transition-colors duration-150">
              Get started
            </Link>
            <span className="text-zinc-400 font-normal">
              © {new Date().getFullYear()} BookTime
            </span>
          </div>
        </div>
      </footer>
    </div>
  )
}
