import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { AppLayout } from '../components/AppLayout'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { RescheduleModal } from '../components/RescheduleModal'
import { bookingService } from '../services/bookingService'
import { generateGoogleCalendarUrl } from '../utils/calendar'
import type { Booking } from '../types'
import {
  AlertCircle,
  Calendar,
  CalendarPlus,
  CalendarSync,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  RefreshCw,
  Search,
  UserCheck,
  X,
} from 'lucide-react'

type MeetingTab = 'upcoming' | 'past' | 'cancelled'

const TAB_LABELS: Record<MeetingTab, string> = {
  upcoming: 'Upcoming Meetings',
  past: 'Past Meetings',
  cancelled: 'Cancelled Meetings',
}

function formatMeetingDateTime(startIso: string, endIso: string, timezone: string) {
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

export const Meetings = () => {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<MeetingTab>('upcoming')
  const [meetings, setMeetings] = useState<Booking[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [rescheduleTarget, setRescheduleTarget] = useState<Booking | null>(null)

  const requestIdRef = useRef(0)

  const buildParams = (tab: MeetingTab, cursor?: string) => {
    const base: {
      type?: 'upcoming' | 'past'
      status?: string
      limit: number
      cursor?: string
    } = { limit: 10 }

    if (tab === 'upcoming') base.type = 'upcoming'
    else if (tab === 'past') base.type = 'past'
    else if (tab === 'cancelled') base.status = 'CANCELLED'

    if (cursor) base.cursor = cursor
    return base
  }

  const fetchMeetings = useCallback(async (tab: MeetingTab) => {
    const currentId = ++requestIdRef.current
    try {
      setLoading(true)
      setLoadingMore(false)
      setLoadError(null)
      setMeetings([])
      setNextCursor(null)
      setHasMore(false)
      setTotalCount(0)

      const res = await bookingService.getBookings(buildParams(tab))
      if (currentId !== requestIdRef.current) return

      setMeetings(res.bookings)
      setNextCursor(res.nextCursor)
      setHasMore(res.hasMore)
      setTotalCount(res.total)
    } catch (err: unknown) {
      if (currentId !== requestIdRef.current) return
      setLoadError(err instanceof Error ? err.message : 'Failed to load meetings')
    } finally {
      if (currentId === requestIdRef.current) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    fetchMeetings(activeTab)
  }, [activeTab, fetchMeetings])

  const handleLoadMore = async () => {
    if (!hasMore || !nextCursor || loadingMore || loading) return
    const currentId = requestIdRef.current

    try {
      setLoadingMore(true)
      setActionError(null)
      const res = await bookingService.getBookings(buildParams(activeTab, nextCursor))
      if (currentId !== requestIdRef.current) return

      setMeetings((prev) => {
        const seen = new Set(prev.map((m) => m.id))
        return [...prev, ...res.bookings.filter((m) => !seen.has(m.id))]
      })
      setNextCursor(res.nextCursor)
      setHasMore(res.hasMore)
    } catch (err: unknown) {
      if (currentId !== requestIdRef.current) return
      setActionError(err instanceof Error ? err.message : 'Failed to load more meetings')
    } finally {
      if (currentId === requestIdRef.current) {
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
      setMeetings((prev) => prev.map((m) => (m.id === cancelTarget.id ? res.booking : m)))
      setActionSuccess(`Cancelled meeting with ${cancelTarget.guestName}.`)
      setCancelTarget(null)
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to cancel meeting')
    } finally {
      setCancelling(false)
    }
  }

  const filteredMeetings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return meetings
    return meetings.filter(
      (m) =>
        m.guestName.toLowerCase().includes(q) ||
        m.guestEmail.toLowerCase().includes(q) ||
        (m.eventType?.name || '').toLowerCase().includes(q) ||
        (m.eventType?.location || '').toLowerCase().includes(q)
    )
  }, [meetings, searchQuery])

  if (!user) return null

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-5 border-b border-zinc-200">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-zinc-900">Meetings</h1>
            <p className="text-xs text-zinc-500 mt-1">
              View, search, reschedule, or cancel scheduled meetings across your calendar.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter loaded meetings..."
              aria-label="Filter loaded meetings"
              className="w-full h-9 pl-8.5 pr-3 bg-white border border-zinc-200 rounded-md text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#2563eb] transition-colors duration-150"
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-1 border-b border-zinc-200">
          {(['upcoming', 'past', 'cancelled'] as MeetingTab[]).map((tab) => {
            const active = activeTab === tab
            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setActiveTab(tab)
                  setActionError(null)
                  setActionSuccess(null)
                }}
                className={`px-3.5 py-2.5 text-xs font-medium border-b-2 -mb-px whitespace-nowrap inline-flex items-center gap-2 transition-colors duration-150 cursor-pointer ${
                  active
                    ? 'border-[#2563eb] text-zinc-900 font-semibold'
                    : 'border-transparent text-zinc-500 hover:text-zinc-900'
                }`}
              >
                <span>{TAB_LABELS[tab]}</span>
                {active && !loading && !loadError && (
                  <span className="px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600 text-[10px] font-mono tabular-nums">
                    {totalCount}
                  </span>
                )}
              </button>
            )
          })}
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

        {loading ? (
          <div className="bg-white border border-zinc-200 rounded-lg divide-y divide-zinc-100">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="p-4 sm:p-5 flex items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="h-3.5 w-40 bg-zinc-100 rounded animate-pulse" />
                  <div className="h-3 w-64 bg-zinc-100 rounded animate-pulse" />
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
              onClick={() => fetchMeetings(activeTab)}
              className="h-8 px-3.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : filteredMeetings.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-lg p-10 text-center">
            <div className="w-9 h-9 rounded-md bg-zinc-100 flex items-center justify-center text-zinc-400 mx-auto mb-3">
              <Calendar className="w-4.5 h-4.5" />
            </div>
            <h3 className="text-xs font-semibold text-zinc-900">
              {searchQuery ? 'No matching meetings' : `No ${activeTab} meetings`}
            </h3>
            <p className="text-xs text-zinc-500 mt-1 max-w-xs mx-auto">
              {searchQuery
                ? 'Try a different guest name, email, or meeting type.'
                : activeTab === 'upcoming'
                ? 'When guests schedule time through your BookTime links, upcoming meetings appear here.'
                : activeTab === 'past'
                ? 'Completed meetings you have hosted will appear here.'
                : 'Cancelled meetings will appear here for reference.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-white border border-zinc-200 rounded-lg divide-y divide-zinc-200/80">
              {filteredMeetings.map((m) => {
                const { dateStr, timeStr } = formatMeetingDateTime(
                  m.startTime,
                  m.endTime,
                  user.timezone
                )
                return (
                  <div
                    key={m.id}
                    className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4 hover:bg-zinc-50/70 transition-colors duration-150"
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[13px] text-zinc-900">
                          {m.eventType?.name || 'Scheduled Meeting'}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                            m.status === 'CONFIRMED'
                              ? 'bg-[#eff6ff] text-[#2563eb] border-[#bfdbfe]'
                              : 'bg-red-50 text-red-700 border-red-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              m.status === 'CONFIRMED' ? 'bg-[#2563eb]' : 'bg-red-600'
                            }`}
                          />
                          {m.status === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-600 font-mono text-[11px]">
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
                          <span className="text-zinc-700 font-medium">{m.guestName}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-zinc-400" />
                          {m.guestEmail}
                        </span>
                        {m.eventType?.location && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-zinc-400" />
                            {m.eventType.location}
                          </span>
                        )}
                      </div>

                      {m.answers && m.answers.length > 0 && (
                        <div className="mt-2.5 pt-2.5 border-t border-zinc-100 space-y-1 bg-zinc-50 px-3 py-2 rounded-md">
                          <p className="text-[11px] font-medium text-zinc-500">Guest responses</p>
                          {m.answers.map((ans) => (
                            <p key={ans.id || ans.label} className="text-xs text-zinc-700">
                              <span className="font-medium text-zinc-900">{ans.label}: </span>
                              {ans.value}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>

                    {m.status === 'CONFIRMED' && (
                      <div className="flex flex-wrap items-center gap-2 lg:self-center shrink-0">
                        <a
                          href={generateGoogleCalendarUrl({
                            title: `${m.eventType?.name || 'Meeting'} with ${m.guestName}`,
                            startTime: m.startTime,
                            endTime: m.endTime,
                            description: m.eventType?.description,
                            guestName: m.guestName,
                            guestEmail: m.guestEmail,
                            hostName: user.name,
                            hostEmail: user.email,
                            location: m.eventType?.location || undefined,
                            answers: m.answers,
                          })}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150"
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
                            setRescheduleTarget(m)
                          }}
                          className="h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
                        >
                          <CalendarSync className="w-3.5 h-3.5 text-zinc-500" />
                          <span>Reschedule</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActionError(null)
                            setActionSuccess(null)
                            setCancelTarget(m)
                          }}
                          className="h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:border-red-200 hover:bg-red-50 text-zinc-600 hover:text-red-700 text-xs font-medium transition-colors duration-150 cursor-pointer"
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
              <div className="flex items-center justify-between pt-1">
                <p className="text-xs text-zinc-500 tabular-nums">
                  Showing {meetings.length} of {totalCount}
                </p>
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="h-8 px-4 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 hover:border-zinc-300 text-zinc-700 text-xs font-medium transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loadingMore ? 'Loading more...' : 'Load More'}
                </button>
              </div>
            )}
          </div>
        )}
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
        booking={rescheduleTarget}
        hostUsername={user.username}
        hostTimezone={user.timezone}
        onClose={() => setRescheduleTarget(null)}
        onRescheduled={(updated) => {
          setMeetings((prev) => prev.map((m) => (m.id === updated.id ? updated : m)))
          setActionSuccess(`Meeting with ${updated.guestName} rescheduled.`)
          setRescheduleTarget(null)
        }}
      />
    </AppLayout>
  )
}
