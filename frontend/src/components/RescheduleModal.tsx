import { useEffect, useState } from 'react'
import { publicService } from '../services/publicService'
import { bookingService } from '../services/bookingService'
import type { Booking, TimeSlot } from '../types'
import {
  AlertCircle,
  ArrowRight,
  CalendarSync,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react'

interface RescheduleModalProps {
  booking: Booking | null
  hostUsername: string
  hostTimezone: string
  onClose: () => void
  onRescheduled: (updated: Booking) => void
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const DAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function formatDateTime(startIso: string, endIso: string, timezone: string) {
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

function formatSlotTime(timeStr: string) {
  const [h, m] = timeStr.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const displayH = h % 12 === 0 ? 12 : h % 12
  return `${displayH}:${String(m).padStart(2, '0')} ${period}`
}

export const RescheduleModal = ({
  booking,
  hostUsername,
  hostTimezone,
  onClose,
  onRescheduled,
}: RescheduleModalProps) => {
  const [currentMonth, setCurrentMonth] = useState(() => new Date())
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [slots, setSlots] = useState<TimeSlot[]>([])
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (booking) {
      setCurrentMonth(new Date())
      setSelectedDate(null)
      setSlots([])
      setSelectedSlot(null)
      setError(null)
    }
  }, [booking])

  useEffect(() => {
    if (!booking || !hostUsername || !booking.eventType?.slug || !selectedDate) {
      setSlots([])
      setSelectedSlot(null)
      return
    }

    let cancelled = false
    const loadSlots = async () => {
      try {
        setLoadingSlots(true)
        setSelectedSlot(null)
        setError(null)
        const data = await publicService.getSlots(
          hostUsername,
          booking.eventType!.slug!,
          selectedDate,
          booking.token,
          booking.id
        )
        if (!cancelled) setSlots(data.slots)
      } catch {
        if (!cancelled) setSlots([])
      } finally {
        if (!cancelled) setLoadingSlots(false)
      }
    }

    loadSlots()
    return () => {
      cancelled = true
    }
  }, [booking, hostUsername, selectedDate])

  if (!booking) return null

  const year = currentMonth.getFullYear()
  const month = currentMonth.getMonth()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDay = new Date(year, month, 1).getDay()
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const currentFormatted = formatDateTime(booking.startTime, booking.endTime, hostTimezone)

  const isDateDisabled = (dayNumber: number) => {
    const d = new Date(year, month, dayNumber)
    d.setHours(0, 0, 0, 0)
    return d.getTime() < today.getTime()
  }

  const formatDateKey = (dayNumber: number) =>
    `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`

  const handleConfirm = async () => {
    if (!selectedSlot) return
    setError(null)
    setSubmitting(true)
    try {
      const res = await bookingService.rescheduleBooking(booking.id, {
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
      })
      onRescheduled(res.booking)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to reschedule meeting')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-lg border border-zinc-200 shadow-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="px-5 py-4 border-b border-zinc-200 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 flex items-center gap-2 tracking-tight">
              <CalendarSync className="w-4 h-4 text-[#2563eb]" />
              <span>Reschedule Meeting</span>
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              {booking.guestName} · {booking.eventType?.name || 'Meeting'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-md border border-zinc-200 hover:bg-zinc-50 flex items-center justify-center text-zinc-500 hover:text-zinc-900 transition-colors duration-150 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-md border border-red-200 bg-red-50 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-3 bg-zinc-50 rounded-md border border-zinc-200/80 text-xs space-y-0.5">
            <p className="font-medium text-zinc-500">Current time</p>
            <p className="text-zinc-900 font-medium font-mono text-[11px]">
              {currentFormatted.dateStr} · {currentFormatted.timeStr} ({hostTimezone})
            </p>
          </div>

          <div className="border border-zinc-200 rounded-lg p-4 bg-white">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-zinc-900">
                {MONTH_NAMES[month]} {year}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
                  }
                  disabled={year === today.getFullYear() && month === today.getMonth()}
                  className="w-7 h-7 rounded-md border border-zinc-200 hover:bg-zinc-50 flex items-center justify-center text-zinc-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors duration-150 cursor-pointer"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
                  }
                  className="w-7 h-7 rounded-md border border-zinc-200 hover:bg-zinc-50 flex items-center justify-center text-zinc-600 transition-colors duration-150 cursor-pointer"
                  aria-label="Next month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-1">
              {DAY_HEADERS.map((dh) => (
                <div key={dh} className="text-[11px] font-medium text-zinc-400 py-1">
                  {dh}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`empty-${i}`} className="h-8.5" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const dayNum = i + 1
                const dateKey = formatDateKey(dayNum)
                const disabled = isDateDisabled(dayNum)
                const isSelected = selectedDate === dateKey
                return (
                  <button
                    key={dateKey}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSelectedDate(dateKey)}
                    className={`h-8.5 rounded-md text-xs font-medium tabular-nums flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                      disabled
                        ? 'text-zinc-300 cursor-not-allowed'
                        : isSelected
                        ? 'bg-[#2563eb] text-white font-semibold'
                        : 'text-zinc-800 hover:bg-zinc-100'
                    }`}
                  >
                    {dayNum}
                  </button>
                )
              })}
            </div>
          </div>

          {selectedDate && (
            <div className="border border-zinc-200 rounded-lg p-4 bg-white space-y-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 font-mono">
                Available times · {selectedDate}
              </h3>

              {loadingSlots ? (
                <div className="grid grid-cols-3 gap-2">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-8.5 rounded-md bg-zinc-100 animate-pulse" />
                  ))}
                </div>
              ) : slots.length === 0 ? (
                <p className="py-4 text-center text-zinc-500 text-xs">
                  No available times on this date.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
                  {slots.map((slot) => {
                    const isSelected = selectedSlot?.time === slot.time
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={`h-8.5 px-2.5 rounded-md text-xs font-mono font-medium border flex items-center justify-between transition-colors duration-150 cursor-pointer ${
                          isSelected
                            ? 'bg-[#2563eb] border-[#2563eb] text-white'
                            : 'bg-white border-zinc-200 text-zinc-800 hover:border-zinc-400 hover:bg-zinc-50'
                        }`}
                      >
                        <span>{formatSlotTime(slot.time)}</span>
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-white shrink-0" />}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {selectedSlot && (
            <div className="p-3 rounded-md bg-[#eff6ff] border border-[#bfdbfe] text-xs text-[#2563eb]">
              New time:{' '}
              <span className="font-mono font-semibold">
                {selectedDate} · {formatSlotTime(selectedSlot.time)} ({hostTimezone})
              </span>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-zinc-50 border-t border-zinc-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium transition-colors duration-150 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!selectedSlot || submitting}
            onClick={handleConfirm}
            className="h-9 px-4 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <span>{submitting ? 'Rescheduling...' : 'Confirm Reschedule'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
