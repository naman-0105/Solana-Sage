import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { AppLayout } from '../components/AppLayout'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { RescheduleModal } from '../components/RescheduleModal'
import { bookingService } from '../services/bookingService'
import { eventService } from '../services/eventService'
import { availabilityService } from '../services/availabilityService'
import { generateGoogleCalendarUrl } from '../utils/calendar'
import type { AvailabilityRule, Booking, EventType } from '../types'
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CalendarPlus,
  CalendarSync,
  CheckCircle2,
  Clock,
  Globe,
  Link2,
  Mail,
  MapPin,
  Plus,
  RefreshCw,
  UserCheck,
  X,
} from 'lucide-react'

const SHORT_DAYS: Record<number, string> = {
  0: 'Sun',
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
}

type BookingTab = 'upcoming' | 'past' | 'cancelled'

function formatBookingDateTime(startIso: string, endIso: string, timezone: string) {
  try {
    const start = new Date(startIso)
    const end = new Date(endIso)
    const dateStr = start.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: timezone || 'UTC',
    })
    const startTimeStr = start.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: timezone || 'UTC',
    })
    const endTimeStr = end.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: timezone || 'UTC',
    })
    return { dateStr, timeStr: `${startTimeStr} – ${endTimeStr}` }
  } catch {
    return { dateStr: startIso, timeStr: endIso }
  }
}

export const Dashboard = () => {
  const { user } = useAuth()

  const [bookingTab, setBookingTab] = useState<BookingTab>('upcoming')
  const [bookings, setBookings] = useState<Booking[]>([])
  const [upcomingCount, setUpcomingCount] = useState(0)
  const [totalMeetingsCount, setTotalMeetingsCount] = useState(0)
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [events, setEvents] = useState<EventType[]>([])
  const [availabilityRules, setAvailabilityRules] = useState<AvailabilityRule[]>([])
  const [loadingSummary, setLoadingSummary] = useState(true)
  const [loadingBookings, setLoadingBookings] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const requestIdRef = useRef(0)

  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [reschedulingBooking, setReschedulingBooking] = useState<Booking | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)

  const loadSummaryData = useCallback(async () => {
    try {
      setLoadingSummary(true)
      const [fetchedEvents, fetchedRules, totalRes, upcomingRes] = await Promise.all([
        eventService.getEvents(),
        availabilityService.getAvailability(),
        bookingService.getBookings({ limit: 1 }),
        bookingService.getBookings({ type: 'upcoming', limit: 1 }),
      ])
      setEvents(fetchedEvents)
      setAvailabilityRules(fetchedRules)
      setTotalMeetingsCount(totalRes.total)
      setUpcomingCount(upcomingRes.total)
    } catch {
      // Summary errors handled silently so primary meeting list still renders
    } finally {
      setLoadingSummary(false)
    }
  }, [])

  const loadBookingsPage = useCallback(async (tab: BookingTab) => {
    const currentRequestId = ++requestIdRef.current
    try {
      setLoadingBookings(true)
      setLoadingMore(false)
      setLoadError(null)
      setBookings([])
      setNextCursor(null)
      setHasMore(false)

      const params: { type?: 'upcoming' | 'past'; status?: string; limit: number } = { limit: 10 }
      if (tab === 'upcoming') params.type = 'upcoming'
      else if (tab === 'past') params.type = 'past'
      else if (tab === 'cancelled') params.status = 'CANCELLED'

      const bookingsRes = await bookingService.getBookings(params)
      if (currentRequestId !== requestIdRef.current) return

      setBookings(bookingsRes.bookings)
      setNextCursor(bookingsRes.nextCursor)
      setHasMore(bookingsRes.hasMore)
      if (tab === 'upcoming') {
        setUpcomingCount(bookingsRes.total)
      }
    } catch (err: unknown) {
      if (currentRequestId !== requestIdRef.current) return
      setLoadError(err instanceof Error ? err.message : 'Failed to load meetings')
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setLoadingBookings(false)
      }
    }
  }, [])

  useEffect(() => {
    loadSummaryData()
  }, [loadSummaryData])

  useEffect(() => {
    loadBookingsPage(bookingTab)
  }, [bookingTab, loadBookingsPage])

  const handleLoadMore = async () => {
    if (!hasMore || !nextCursor || loadingMore || loadingBookings) return
    const currentRequestId = requestIdRef.current

    try {
      setLoadingMore(true)
      setActionError(null)

      const params: { type?: 'upcoming' | 'past'; status?: string; limit: number; cursor: string } = {
        limit: 10,
        cursor: nextCursor,
      }
      if (bookingTab === 'upcoming') params.type = 'upcoming'
      else if (bookingTab === 'past') params.type = 'past'
      else if (bookingTab === 'cancelled') params.status = 'CANCELLED'

      const bookingsRes = await bookingService.getBookings(params)
      if (currentRequestId !== requestIdRef.current) return

      setBookings((prev) => {
        const existingIds = new Set(prev.map((b) => b.id))
        const newBookings = bookingsRes.bookings.filter((b) => !existingIds.has(b.id))
        return [...prev, ...newBookings]
      })
      setNextCursor(bookingsRes.nextCursor)
      setHasMore(bookingsRes.hasMore)
    } catch (err: unknown) {
      if (currentRequestId !== requestIdRef.current) return
      setActionError(err instanceof Error ? err.message : 'Failed to load more meetings')
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setLoadingMore(false)
      }
    }
  }

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return
    try {
      setCancelling(true)
      setActionError(null)
      setActionSuccess(null)
      const res = await bookingService.cancelBooking(cancelTarget.id)
      setBookings((prev) => prev.map((b) => (b.id === cancelTarget.id ? res.booking : b)))
      if (bookingTab === 'upcoming') {
        setUpcomingCount((c) => Math.max(0, c - 1))
      }
      setActionSuccess(`Meeting with ${cancelTarget.guestName} cancelled.`)
      setCancelTarget(null)
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to cancel meeting')
    } finally {
      setCancelling(false)
    }
  }

  if (!user) return null

  const activeDays = Array.from(new Set(availabilityRules.map((r) => r.dayOfWeek)))
    .sort((a, b) => (a === 0 ? 7 : a) - (b === 0 ? 7 : b))
    .map((d) => SHORT_DAYS[d])

  const activeEventTypesCount = events.filter((e) => e.isActive).length

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-5 border-b border-zinc-200">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-900">
              Welcome back, {user.name.split(' ')[0]}
            </h1>
            <p className="text-xs text-zinc-500 mt-1">
              Overview of your upcoming meetings, meeting types, and availability.
            </p>
          </div>
          <Link
            to="/events/new"
            className="h-9 px-3.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-medium rounded-md inline-flex items-center justify-center gap-1.5 transition-colors duration-150 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create</span>
          </Link>
        </div>

        {/* Asymmetric Bento Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="bg-white border border-zinc-200 rounded-lg p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-medium">Upcoming Meetings</span>
                <Calendar className="w-4 h-4 text-[#2563eb]" />
              </div>
              <p className="text-2xl font-semibold tracking-tight text-zinc-900 mt-3 tabular-nums">
                {loadingSummary && loadingBookings ? '—' : upcomingCount}
              </p>
            </div>

            <div className="bg-white border border-zinc-200 rounded-lg p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-medium">Total Meetings</span>
                <Clock className="w-4 h-4 text-zinc-400" />
              </div>
              <p className="text-2xl font-semibold tracking-tight text-zinc-900 mt-3 tabular-nums">
                {loadingSummary ? '—' : totalMeetingsCount}
              </p>
            </div>

            <Link
              to="/events"
              className="col-span-2 sm:col-span-1 bg-white border border-zinc-200 hover:border-zinc-300 rounded-lg p-4 flex flex-col justify-between transition-colors duration-150 group"
            >
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-medium">Meeting Types</span>
                <Link2 className="w-4 h-4 text-zinc-400 group-hover:text-[#2563eb] transition-colors duration-150" />
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <p className="text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums">
                  {loadingSummary ? '—' : events.length}
                </p>
                {!loadingSummary && (
                  <span className="text-[11px] text-zinc-500 tabular-nums">
                    {activeEventTypesCount} active
                  </span>
                )}
              </div>
            </Link>
          </div>

          <Link
            to="/availability"
            className="lg:col-span-5 bg-white border border-zinc-200 hover:border-zinc-300 rounded-lg p-4 flex flex-col justify-between transition-colors duration-150 group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-500">Availability</span>
              <span className="text-[11px] font-medium text-[#2563eb] inline-flex items-center gap-1">
                <span>Manage</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform duration-150" />
              </span>
            </div>

            <div className="mt-3 space-y-1.5">
              {loadingSummary ? (
                <div className="h-4 w-48 bg-zinc-100 rounded animate-pulse" />
              ) : activeDays.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1">
                  {activeDays.map((day) => (
                    <span
                      key={day}
                      className="px-2 py-0.5 rounded bg-[#eff6ff] border border-[#bfdbfe] text-[#2563eb] text-[11px] font-medium"
                    >
                      {day}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500">No weekly hours configured yet.</p>
              )}

              <p className="text-[11px] text-zinc-500 font-mono flex items-center gap-1.5 pt-0.5">
                <Globe className="w-3 h-3 text-zinc-400" />
                <span>{user.timezone}</span>
              </p>
            </div>
          </Link>
        </div>

        {/* Meetings Activity */}
        <div className="space-y-4 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-200">
            <div className="flex items-center flex-wrap gap-1">
              {(
                [
                  { id: 'upcoming', label: 'Upcoming Meetings' },
                  { id: 'past', label: 'Past Meetings' },
                  { id: 'cancelled', label: 'Cancelled Meetings' },
                ] as Array<{ id: BookingTab; label: string }>
              ).map((tab) => {
                const active = bookingTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setBookingTab(tab.id)
                      setActionError(null)
                      setActionSuccess(null)
                    }}
                    className={`px-3 py-2.5 text-xs font-medium border-b-2 -mb-px whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                      active
                        ? 'border-[#2563eb] text-zinc-900 font-semibold'
                        : 'border-transparent text-zinc-500 hover:text-zinc-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>

            <Link
              to="/meetings"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-900 pb-2 transition-colors duration-150"
            >
              <span>All meetings</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {actionError && (
            <div className="p-3 rounded-md border border-red-200 bg-red-50 text-red-700 text-xs flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {actionError}
              </span>
              <button
                type="button"
                onClick={() => setActionError(null)}
                className="text-red-500 hover:text-red-700 cursor-pointer"
                aria-label="Dismiss error"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {actionSuccess && (
            <div className="p-3 rounded-md border border-[#bfdbfe] bg-[#eff6ff] text-[#2563eb] text-xs flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {actionSuccess}
              </span>
              <button
                type="button"
                onClick={() => setActionSuccess(null)}
                className="text-[#2563eb]/70 hover:text-[#2563eb] cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {loadingBookings ? (
            <div className="bg-white border border-zinc-200 rounded-lg divide-y divide-zinc-100">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="p-4 sm:p-5 flex items-center justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="h-3.5 w-36 bg-zinc-100 rounded animate-pulse" />
                    <div className="h-3 w-56 bg-zinc-100 rounded animate-pulse" />
                  </div>
                  <div className="h-8 w-24 bg-zinc-100 rounded-md animate-pulse" />
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div className="bg-white border border-zinc-200 rounded-lg p-10 text-center">
              <AlertCircle className="w-6 h-6 text-red-600 mx-auto mb-2.5" />
              <h3 className="text-sm font-semibold text-zinc-900">Unable to load meetings</h3>
              <p className="text-xs text-zinc-500 mt-1 mb-4">{loadError}</p>
              <button
                type="button"
                onClick={() => loadBookingsPage(bookingTab)}
                className="h-8 px-3.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>
          ) : bookings.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-lg p-10 text-center">
              <div className="w-9 h-9 rounded-md bg-zinc-100 flex items-center justify-center text-zinc-400 mx-auto mb-3">
                <Calendar className="w-4.5 h-4.5" />
              </div>
              <h3 className="text-xs font-semibold text-zinc-900">
                No {bookingTab} meetings
              </h3>
              <p className="text-xs text-zinc-500 max-w-xs mx-auto mt-1">
                {bookingTab === 'upcoming'
                  ? 'When guests schedule meetings through your booking links, they will appear here.'
                  : bookingTab === 'past'
                  ? 'Past meetings you have hosted will be listed here.'
                  : 'Cancelled meetings will be listed here.'}
              </p>
              {bookingTab === 'upcoming' && events.length > 0 && (
                <a
                  href={`/book/${user.username}/${events[0].slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 mt-4 text-xs font-medium text-[#2563eb] hover:underline"
                >
                  <span>Preview your booking page</span>
                  <ArrowRight className="w-3 h-3" />
                </a>
              )}
            </div>
          ) : (
            <>
              <div className="bg-white border border-zinc-200 rounded-lg divide-y divide-zinc-200/80">
                {bookings.map((b) => {
                  const { dateStr, timeStr } = formatBookingDateTime(
                    b.startTime,
                    b.endTime,
                    user.timezone
                  )
                  return (
                    <div
                      key={b.id}
                      className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4 hover:bg-zinc-50/70 transition-colors duration-150"
                    >
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[13px] text-zinc-900">
                            {b.eventType?.name || 'Scheduled Meeting'}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                              b.status === 'CONFIRMED'
                                ? 'bg-[#eff6ff] text-[#2563eb] border-[#bfdbfe]'
                                : 'bg-red-50 text-red-700 border-red-200'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                b.status === 'CONFIRMED' ? 'bg-[#2563eb]' : 'bg-red-600'
                              }`}
                            />
                            {b.status === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-zinc-600">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                            {dateStr}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-zinc-400" />
                            {timeStr}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 pt-0.5">
                          <span className="inline-flex items-center gap-1.5">
                            <UserCheck className="w-3.5 h-3.5 text-zinc-400" />
                            <span className="text-zinc-700 font-medium">{b.guestName}</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-zinc-400" />
                            {b.guestEmail}
                          </span>
                          {b.eventType?.location && (
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-zinc-400" />
                              {b.eventType.location}
                            </span>
                          )}
                        </div>

                        {b.answers && b.answers.length > 0 && (
                          <div className="mt-2.5 pt-2.5 border-t border-zinc-100 space-y-1 bg-zinc-50 px-3 py-2 rounded-md">
                            <p className="text-[11px] font-medium text-zinc-500">Guest responses</p>
                            {b.answers.map((ans) => (
                              <p key={ans.id || ans.label} className="text-xs text-zinc-700">
                                <span className="font-medium text-zinc-900">{ans.label}: </span>
                                {ans.value}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>

                      {b.status === 'CONFIRMED' && (
                        <div className="flex flex-wrap items-center gap-2 lg:self-center shrink-0">
                          <a
                            href={generateGoogleCalendarUrl({
                              title: `${b.eventType?.name || 'Meeting'} with ${b.guestName}`,
                              startTime: b.startTime,
                              endTime: b.endTime,
                              description: b.eventType?.description,
                              guestName: b.guestName,
                              guestEmail: b.guestEmail,
                              hostName: user.name,
                              hostEmail: user.email,
                              location: b.eventType?.location || undefined,
                              answers: b.answers,
                            })}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-8 px-2.5 rounded-md border border-zinc-200 hover:border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150"
                            title="Add to Google Calendar"
                          >
                            <CalendarPlus className="w-3.5 h-3.5 text-zinc-500" />
                            <span>Calendar</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => {
                              setActionError(null)
                              setActionSuccess(null)
                              setReschedulingBooking(b)
                            }}
                            className="h-8 px-2.5 rounded-md border border-zinc-200 hover:border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
                          >
                            <CalendarSync className="w-3.5 h-3.5 text-zinc-500" />
                            <span>Reschedule</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setActionError(null)
                              setActionSuccess(null)
                              setCancelTarget(b)
                            }}
                            className="h-8 px-2.5 rounded-md border border-zinc-200 hover:border-red-200 bg-white hover:bg-red-50 text-zinc-600 hover:text-red-700 text-xs font-medium transition-colors duration-150 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              {hasMore && (
                <div className="pt-1 flex justify-center">
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="h-8 px-4 rounded-md border border-zinc-200 hover:border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {loadingMore ? 'Loading more...' : 'Load More'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this meeting?"
        description={
          cancelTarget
            ? `This will cancel your meeting "${cancelTarget.eventType?.name || 'Meeting'}" with ${cancelTarget.guestName} and notify both of you by email.`
            : ''
        }
        confirmLabel="Cancel meeting"
        cancelLabel="Keep meeting"
        destructive
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />

      <RescheduleModal
        booking={reschedulingBooking}
        hostUsername={user.username}
        hostTimezone={user.timezone}
        onClose={() => setReschedulingBooking(null)}
        onRescheduled={(updated) => {
          setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)))
          setActionSuccess(`Meeting with ${updated.guestName} rescheduled.`)
          setReschedulingBooking(null)
        }}
      />
    </AppLayout>
  )
}
