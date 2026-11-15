import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { eventService } from '../services/eventService'
import { availabilityService } from '../services/availabilityService'
import type { AvailabilityRule, EventType } from '../types'
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  Edit2,
  ExternalLink,
  Link2,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react'

const SHORT_DAYS: Record<number, string> = {
  0: 'Sun', 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat',
}

export const EventsList = () => {
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [events, setEvents] = useState<EventType[]>([])
  const [rules, setRules] = useState<AvailabilityRule[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState<string | null>(() =>
    (location.state as { availabilitySaved?: boolean } | null)?.availabilitySaved
      ? 'Your availability is saved. Create your first meeting type to start accepting bookings.'
      : null
  )
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<EventType | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if ((location.state as { availabilitySaved?: boolean } | null)?.availabilitySaved) {
      navigate(location.pathname, { replace: true, state: {} })
    }
  }, [location.pathname, location.state, navigate])

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')
      const [eventsData, rulesData] = await Promise.all([
        eventService.getEvents(),
        availabilityService.getAvailability(),
      ])
      setEvents(eventsData)
      setRules(rulesData)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load meeting types')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const activeDaysSummary = useMemo(() => {
    const days = Array.from(new Set(rules.map((r) => r.dayOfWeek))).sort(
      (a, b) => (a === 0 ? 7 : a) - (b === 0 ? 7 : b)
    )
    if (days.length === 0) return 'No weekly hours set'
    return days.map((d) => SHORT_DAYS[d]).join(', ')
  }, [rules])

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return events
    return events.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.slug.toLowerCase().includes(q) ||
        (e.location || '').toLowerCase().includes(q)
    )
  }, [events, searchQuery])

  const handleCopyLink = (slug: string) => {
    if (!user) return
    const url = `${window.location.origin}/book/${user.username}/${slug}`
    navigator.clipboard.writeText(url)
    setCopiedSlug(slug)
    setTimeout(() => setCopiedSlug(null), 2000)
  }

  const handleToggleActive = async (event: EventType) => {
    try {
      setTogglingId(event.id)
      setError('')
      const updated = await eventService.updateEvent(event.id, {
        isActive: !event.isActive,
      })
      setEvents((prev) => prev.map((e) => (e.id === event.id ? updated : e)))
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update meeting type status')
    } finally {
      setTogglingId(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      setDeleting(true)
      setError('')
      await eventService.deleteEvent(deleteTarget.id)
      setEvents((prev) => prev.filter((e) => e.id !== deleteTarget.id))
      setNotice(`Deleted "${deleteTarget.name}".`)
      setDeleteTarget(null)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete meeting type')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-5 border-b border-zinc-200">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900">Meeting Types</h1>
          <p className="text-xs text-zinc-500 mt-1">
            Create shareable booking links with custom durations, notices, and questions.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {events.length > 0 && (
            <div className="relative sm:w-56">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search meeting types..."
                aria-label="Search meeting types"
                className="w-full h-9 pl-8.5 pr-3 bg-white border border-zinc-200 rounded-md text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#2563eb] transition-colors duration-150"
              />
            </div>
          )}

          <Link
            to="/events/new"
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-medium rounded-md transition-colors duration-150 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create</span>
          </Link>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-md bg-[#eff6ff] border border-[#bfdbfe] text-[#2563eb] text-xs flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-[#2563eb]/70 hover:text-[#2563eb] cursor-pointer"
            aria-label="Dismiss message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={loadData}
            className="text-xs font-medium underline inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-zinc-200 rounded-lg divide-y divide-zinc-100">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="p-5 flex items-center justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="h-4 w-44 bg-zinc-100 rounded animate-pulse" />
                <div className="h-3 w-72 bg-zinc-100 rounded animate-pulse" />
              </div>
              <div className="h-8 w-32 bg-zinc-100 rounded-md animate-pulse" />
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-lg p-12 text-center">
          <div className="w-10 h-10 rounded-md bg-zinc-100 flex items-center justify-center text-zinc-500 mx-auto mb-3.5">
            <Link2 className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-semibold text-zinc-900">No meeting types yet</h3>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto mt-1 mb-5">
            Create your first meeting type so guests can book time using your availability ({activeDaysSummary}).
          </p>
          <Link
            to="/events/new"
            className="inline-flex items-center gap-1.5 h-9 px-4 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-medium rounded-md transition-colors duration-150"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create</span>
          </Link>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-lg p-10 text-center">
          <p className="text-xs text-zinc-500">No meeting types match “{searchQuery}”.</p>
        </div>
      ) : (
        <div className="bg-white border border-zinc-200 rounded-lg divide-y divide-zinc-200/80">
          {filteredEvents.map((event) => {
            const bookingPath = user ? `/book/${user.username}/${event.slug}` : `/book/${event.slug}`
            return (
              <div
                key={event.id}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-zinc-50/70 transition-colors duration-150"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/events/${event.id}/edit`}
                      className="font-semibold text-[13px] text-zinc-900 hover:text-[#2563eb] transition-colors duration-150"
                    >
                      {event.name}
                    </Link>
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                        event.isActive
                          ? 'bg-[#eff6ff] text-[#2563eb] border-[#bfdbfe]'
                          : 'bg-zinc-100 text-zinc-600 border-zinc-200'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          event.isActive ? 'bg-[#2563eb]' : 'bg-zinc-400'
                        }`}
                      />
                      {event.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <p className="text-[11px] font-mono text-zinc-500 truncate">{bookingPath}</p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 pt-0.5">
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-600 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-zinc-400" />
                      {event.durationMin}m
                    </span>
                    {event.location && (
                      <span className="inline-flex items-center gap-1 truncate max-w-[200px]" title={event.location}>
                        <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        <span className="truncate">{event.location}</span>
                      </span>
                    )}
                    <span className="text-[11px] text-zinc-400">
                      Availability: <span className="text-zinc-600">{activeDaysSummary}</span>
                    </span>
                  </div>

                  {event.description && (
                    <p className="text-xs text-zinc-500 line-clamp-1 pt-0.5">{event.description}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={event.isActive}
                    aria-label={event.isActive ? `Deactivate ${event.name}` : `Activate ${event.name}`}
                    disabled={togglingId === event.id}
                    onClick={() => handleToggleActive(event)}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full border transition-colors duration-150 cursor-pointer disabled:opacity-50 ${
                      event.isActive
                        ? 'bg-[#2563eb] border-[#2563eb]'
                        : 'bg-zinc-200 border-zinc-300'
                    }`}
                    title={event.isActive ? 'Active — click to deactivate' : 'Inactive — click to activate'}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform duration-150 ${
                        event.isActive ? 'translate-x-4' : 'translate-x-0.5'
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyLink(event.slug)}
                    className="h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
                  >
                    {copiedSlug === event.slug ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#2563eb]" />
                        <span className="text-[#2563eb]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-zinc-500" />
                        <span>Copy link</span>
                      </>
                    )}
                  </button>

                  {user && (
                    <a
                      href={bookingPath}
                      target="_blank"
                      rel="noreferrer"
                      title="Open booking page"
                      className="w-8 h-8 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 hover:text-zinc-900 flex items-center justify-center transition-colors duration-150"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}

                  <Link
                    to={`/events/${event.id}/edit`}
                    className="w-8 h-8 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 hover:text-zinc-900 flex items-center justify-center transition-colors duration-150"
                    title="Edit meeting type"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(event)}
                    className="w-8 h-8 rounded-md border border-zinc-200 bg-white hover:bg-red-50 hover:border-red-200 text-zinc-500 hover:text-red-600 flex items-center justify-center transition-colors duration-150 cursor-pointer"
                    title="Delete meeting type"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete meeting type?"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? Its booking link will stop working immediately.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
