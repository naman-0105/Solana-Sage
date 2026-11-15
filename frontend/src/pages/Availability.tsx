import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { ConfirmDialog } from '../components/ConfirmDialog'
import {
  DAYS_CONFIG,
  WeeklyAvailabilityEditor,
  type DaySchedule,
} from '../components/WeeklyAvailabilityEditor'
import { availabilityService } from '../services/availabilityService'
import { getTimezoneOptions } from '../utils/timezones'
import type { AvailabilityOverride } from '../types'
import {
  AlertCircle,
  Calendar as CalendarIcon,
  Check,
  Clock,
  Globe,
  Info,
  Shield,
  Trash2,
} from 'lucide-react'

export const Availability = () => {
  const { user, refreshUser } = useAuth()
  const [activeTab, setActiveTab] = useState<'weekly' | 'overrides' | 'limits'>('weekly')

  const [schedule, setSchedule] = useState<DaySchedule[]>([])
  const [timezone, setTimezone] = useState(() => user?.timezone || 'UTC')
  const [loadingSchedule, setLoadingSchedule] = useState(true)
  const [savingSchedule, setSavingSchedule] = useState(false)

  const [overrides, setOverrides] = useState<AvailabilityOverride[]>([])
  const [loadingOverrides, setLoadingOverrides] = useState(true)
  const [addingOverride, setAddingOverride] = useState(false)
  const [deleteOverrideTarget, setDeleteOverrideTarget] = useState<AvailabilityOverride | null>(null)
  const [deletingOverride, setDeletingOverride] = useState(false)

  const [hostLimitEnabled, setHostLimitEnabled] = useState(false)
  const [hostMaxBookingsCount, setHostMaxBookingsCount] = useState<number>(10)
  const [loadingLimits, setLoadingLimits] = useState(true)
  const [savingLimits, setSavingLimits] = useState(false)

  const [overrideDate, setOverrideDate] = useState('')
  const [overrideIsAvailable, setOverrideIsAvailable] = useState(false)
  const [overrideStart, setOverrideStart] = useState('09:00')
  const [overrideEnd, setOverrideEnd] = useState('17:00')

  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const timezoneOptions = useMemo(() => getTimezoneOptions(timezone), [timezone])

  useEffect(() => {
    if (user?.timezone) {
      setTimezone(user.timezone)
    }
  }, [user?.timezone])

  const loadWeeklyAvailability = async () => {
    try {
      setLoadingSchedule(true)
      const rules = await availabilityService.getAvailability()

      const initialSchedule: DaySchedule[] = DAYS_CONFIG.map(({ dayOfWeek, dayName }) => {
        const dayRules = rules
          .filter((r) => r.dayOfWeek === dayOfWeek)
          .sort((a, b) => a.startTime.localeCompare(b.startTime))

        if (dayRules.length > 0) {
          return {
            dayOfWeek,
            dayName,
            isEnabled: true,
            intervals: dayRules.map((r) => ({ startTime: r.startTime, endTime: r.endTime })),
          }
        }

        const defaultEnabled = dayOfWeek >= 1 && dayOfWeek <= 5
        return {
          dayOfWeek,
          dayName,
          isEnabled: defaultEnabled && rules.length === 0,
          intervals: [{ startTime: '09:00', endTime: '17:00' }],
        }
      })

      setSchedule(initialSchedule)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load availability rules')
    } finally {
      setLoadingSchedule(false)
    }
  }

  const loadOverrides = async () => {
    try {
      setLoadingOverrides(true)
      const data = await availabilityService.getOverrides()
      setOverrides(data)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load date overrides')
    } finally {
      setLoadingOverrides(false)
    }
  }

  const loadHostLimits = async () => {
    try {
      setLoadingLimits(true)
      const data = await availabilityService.getHostLimits()
      if (data.maxBookingsCount && data.maxBookingsCount > 0) {
        setHostLimitEnabled(true)
        setHostMaxBookingsCount(data.maxBookingsCount)
      } else {
        setHostLimitEnabled(false)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load meeting limits')
    } finally {
      setLoadingLimits(false)
    }
  }

  useEffect(() => {
    loadWeeklyAvailability()
    loadOverrides()
    loadHostLimits()
  }, [])

  const showSuccess = (message: string) => {
    setSuccessMessage(message)
    setTimeout(() => setSuccessMessage(''), 3500)
  }

  const handleSaveWeekly = async () => {
    setError('')
    setSuccessMessage('')
    setSavingSchedule(true)

    try {
      const flattenedRules: Array<{ dayOfWeek: number; startTime: string; endTime: string }> = []
      for (const day of schedule) {
        if (day.isEnabled) {
          for (const interval of day.intervals) {
            flattenedRules.push({
              dayOfWeek: day.dayOfWeek,
              startTime: interval.startTime,
              endTime: interval.endTime,
            })
          }
        }
      }

      await availabilityService.setAvailability(flattenedRules, timezone)
      await refreshUser()
      showSuccess('Your availability is saved.')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save availability')
    } finally {
      setSavingSchedule(false)
    }
  }

  const handleAddOverride = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!overrideDate) {
      setError('Please select a date for the override.')
      return
    }

    setError('')
    setSuccessMessage('')
    setAddingOverride(true)

    try {
      const result = await availabilityService.setOverride({
        date: overrideDate,
        isAvailable: overrideIsAvailable,
        startTime: overrideIsAvailable ? overrideStart : undefined,
        endTime: overrideIsAvailable ? overrideEnd : undefined,
      })

      setOverrides((prev) => {
        const filtered = prev.filter((o) => o.id !== result.id && !o.date.startsWith(overrideDate))
        return [...filtered, result].sort((a, b) => a.date.localeCompare(b.date))
      })

      setOverrideDate('')
      setOverrideIsAvailable(false)
      showSuccess('Date override saved.')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add date override')
    } finally {
      setAddingOverride(false)
    }
  }

  const handleConfirmDeleteOverride = async () => {
    if (!deleteOverrideTarget) return
    try {
      setDeletingOverride(true)
      await availabilityService.deleteOverride(deleteOverrideTarget.id)
      setOverrides((prev) => prev.filter((o) => o.id !== deleteOverrideTarget.id))
      setDeleteOverrideTarget(null)
      showSuccess('Date override removed.')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete date override')
    } finally {
      setDeletingOverride(false)
    }
  }

  const handleSaveHostLimits = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccessMessage('')
    setSavingLimits(true)

    try {
      await availabilityService.setHostLimits({
        maxBookingsCount: hostLimitEnabled && hostMaxBookingsCount > 0 ? hostMaxBookingsCount : null,
        maxBookingsPeriod: hostLimitEnabled && hostMaxBookingsCount > 0 ? 'DAY' : null,
      })
      showSuccess('Daily meeting limit saved.')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save daily meeting limit')
    } finally {
      setSavingLimits(false)
    }
  }

  const formatDisplayDate = (dateStr: string) => {
    try {
      const cleanDate = dateStr.split('T')[0]
      const [year, month, day] = cleanDate.split('-').map(Number)
      const d = new Date(Date.UTC(year, month - 1, day))
      return d.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      })
    } catch {
      return dateStr
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-5 border-b border-zinc-200">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900">Availability</h1>
          <p className="text-xs text-zinc-500 mt-1">
            Set the weekly hours, timezone, date overrides, and daily limits that control when guests can book.
          </p>
        </div>

        {activeTab === 'weekly' && (
          <button
            type="button"
            onClick={handleSaveWeekly}
            disabled={savingSchedule || loadingSchedule}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-4 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-medium rounded-md transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{savingSchedule ? 'Saving...' : 'Save Changes'}</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 border-b border-zinc-200">
        <button
          type="button"
          onClick={() => {
            setActiveTab('weekly')
            setError('')
          }}
          className={`px-3.5 py-2.5 text-xs font-medium border-b-2 -mb-px whitespace-nowrap inline-flex items-center gap-2 transition-colors duration-150 cursor-pointer ${
            activeTab === 'weekly'
              ? 'border-[#2563eb] text-zinc-900 font-semibold'
              : 'border-transparent text-zinc-500 hover:text-zinc-900'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Weekly Hours</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('overrides')
            setError('')
          }}
          className={`px-3.5 py-2.5 text-xs font-medium border-b-2 -mb-px whitespace-nowrap inline-flex items-center gap-2 transition-colors duration-150 cursor-pointer ${
            activeTab === 'overrides'
              ? 'border-[#2563eb] text-zinc-900 font-semibold'
              : 'border-transparent text-zinc-500 hover:text-zinc-900'
          }`}
        >
          <CalendarIcon className="w-3.5 h-3.5" />
          <span>Date Overrides</span>
          {overrides.length > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600 text-[10px] font-mono tabular-nums">
              {overrides.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('limits')
            setError('')
          }}
          className={`px-3.5 py-2.5 text-xs font-medium border-b-2 -mb-px whitespace-nowrap inline-flex items-center gap-2 transition-colors duration-150 cursor-pointer ${
            activeTab === 'limits'
              ? 'border-[#2563eb] text-zinc-900 font-semibold'
              : 'border-transparent text-zinc-500 hover:text-zinc-900'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          <span>Meeting Limits</span>
          {hostLimitEnabled && (
            <span className="px-1.5 py-0.5 rounded bg-[#eff6ff] border border-[#bfdbfe] text-[#2563eb] text-[10px] font-medium">
              On
            </span>
          )}
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMessage && (
        <div className="p-3.5 rounded-md bg-[#eff6ff] border border-[#bfdbfe] text-[#2563eb] text-xs flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {activeTab === 'weekly' && (
        <div className="space-y-4">
          {/* Timezone Row */}
          <div className="bg-white border border-zinc-200 rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Globe className="w-4 h-4 text-zinc-500 mt-0.5 shrink-0" />
              <div>
                <label
                  htmlFor="availability-timezone"
                  className="text-[13px] font-medium text-zinc-900 block"
                >
                  Timezone
                </label>
                <p className="text-xs text-zinc-500">
                  Booking slots for all meeting types are calculated in this timezone.
                </p>
              </div>
            </div>
            <select
              id="availability-timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="h-9 px-3 bg-white border border-zinc-200 rounded-md text-xs font-mono text-zinc-900 focus:outline-none focus:border-[#2563eb] sm:min-w-[220px] cursor-pointer"
            >
              {timezoneOptions.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>

          {loadingSchedule ? (
            <div className="bg-white border border-zinc-200 rounded-lg divide-y divide-zinc-100">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="p-4 flex items-center gap-6">
                  <div className="h-4 w-24 bg-zinc-100 rounded animate-pulse" />
                  <div className="h-8 w-44 bg-zinc-100 rounded animate-pulse" />
                </div>
              ))}
            </div>
          ) : (
            <WeeklyAvailabilityEditor schedule={schedule} onChange={setSchedule} />
          )}

          <div className="flex items-start gap-2 text-xs text-zinc-500 px-1">
            <Info className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
            <p>
              Add multiple time intervals per day to block off breaks. Date overrides take priority over weekly hours for specific dates.
            </p>
          </div>
        </div>
      )}

      {activeTab === 'overrides' && (
        <div className="space-y-5">
          <div className="bg-white border border-zinc-200 rounded-lg p-5">
            <h2 className="text-sm font-semibold text-zinc-900 mb-1">Add date override</h2>
            <p className="text-xs text-zinc-500 mb-4">
              Mark holidays as unavailable or set custom hours for a specific date.
            </p>

            <form onSubmit={handleAddOverride} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">Date</label>
                  <input
                    type="date"
                    required
                    value={overrideDate}
                    onChange={(e) => setOverrideDate(e.target.value)}
                    className="w-full px-3 h-9 bg-white border border-zinc-200 rounded-md text-xs font-mono text-zinc-900 focus:outline-none focus:border-[#2563eb]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">Status</label>
                  <div className="flex items-center gap-4 h-9">
                    <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                      <input
                        type="radio"
                        name="overrideType"
                        checked={!overrideIsAvailable}
                        onChange={() => setOverrideIsAvailable(false)}
                        className="accent-[#2563eb] cursor-pointer"
                      />
                      <span>Unavailable all day</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                      <input
                        type="radio"
                        name="overrideType"
                        checked={overrideIsAvailable}
                        onChange={() => setOverrideIsAvailable(true)}
                        className="accent-[#2563eb] cursor-pointer"
                      />
                      <span>Custom hours</span>
                    </label>
                  </div>
                </div>
              </div>

              {overrideIsAvailable && (
                <div className="p-3 bg-zinc-50 rounded-md border border-zinc-200 flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-medium text-zinc-600">Available hours:</span>
                  <input
                    type="time"
                    required
                    value={overrideStart}
                    onChange={(e) => setOverrideStart(e.target.value)}
                    className="h-8 px-2.5 bg-white border border-zinc-200 rounded-md text-xs text-zinc-900 font-mono focus:outline-none focus:border-[#2563eb]"
                  />
                  <span className="text-zinc-400 text-xs">–</span>
                  <input
                    type="time"
                    required
                    value={overrideEnd}
                    onChange={(e) => setOverrideEnd(e.target.value)}
                    className="h-8 px-2.5 bg-white border border-zinc-200 rounded-md text-xs text-zinc-900 font-mono focus:outline-none focus:border-[#2563eb]"
                  />
                </div>
              )}

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={addingOverride}
                  className="h-8.5 px-3.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-medium rounded-md transition-colors duration-150 disabled:opacity-50 cursor-pointer"
                >
                  {addingOverride ? 'Saving...' : 'Add Date Override'}
                </button>
              </div>
            </form>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-zinc-700">Configured overrides</h3>

            {loadingOverrides ? (
              <div className="bg-white border border-zinc-200 rounded-lg p-6">
                <div className="h-4 w-48 bg-zinc-100 rounded animate-pulse" />
              </div>
            ) : overrides.length === 0 ? (
              <div className="bg-white border border-zinc-200 rounded-lg p-8 text-center">
                <CalendarIcon className="w-5 h-5 text-zinc-400 mx-auto mb-2" />
                <p className="text-xs text-zinc-500">No date-specific overrides configured yet.</p>
              </div>
            ) : (
              <div className="bg-white border border-zinc-200 rounded-lg divide-y divide-zinc-200/80">
                {overrides.map((override) => (
                  <div
                    key={override.id}
                    className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-zinc-50/70 transition-colors duration-150"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-md bg-zinc-100 flex items-center justify-center text-zinc-500">
                        <CalendarIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-zinc-900">
                          {formatDisplayDate(override.date)}
                        </p>
                        <p className="text-[11px] font-mono">
                          {override.isAvailable ? (
                            <span className="text-[#2563eb]">
                              Custom hours: {override.startTime} – {override.endTime}
                            </span>
                          ) : (
                            <span className="text-red-700 font-sans font-medium">Unavailable</span>
                          )}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDeleteOverrideTarget(override)}
                      className="w-8 h-8 rounded-md border border-zinc-200 bg-white hover:border-red-200 hover:bg-red-50 text-zinc-500 hover:text-red-600 flex items-center justify-center transition-colors duration-150 cursor-pointer"
                      title="Delete override"
                      aria-label={`Delete override for ${formatDisplayDate(override.date)}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'limits' && (
        <div className="bg-white border border-zinc-200 rounded-lg p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
              <span>Daily meeting limit</span>
            </h2>
            <p className="text-xs text-zinc-500 mt-1">
              Cap the total number of confirmed meetings allowed per day across all your meeting types.
            </p>
          </div>

          {loadingLimits ? (
            <div className="h-12 w-full bg-zinc-100 rounded animate-pulse" />
          ) : (
            <form onSubmit={handleSaveHostLimits} className="space-y-5">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hostLimitEnabled}
                  onChange={(e) => setHostLimitEnabled(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-zinc-300 accent-[#2563eb] cursor-pointer"
                />
                <div>
                  <span className="text-xs font-medium text-zinc-900">
                    Enable host-wide daily meeting limit
                  </span>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    When reached, no further slots are offered for that day in your timezone ({user?.timezone || 'UTC'}).
                  </p>
                </div>
              </label>

              {hostLimitEnabled && (
                <div className="p-4 bg-zinc-50 border border-zinc-200 rounded-md flex flex-wrap items-center gap-2.5">
                  <span className="text-xs text-zinc-700 font-medium">Allow at most</span>
                  <input
                    type="number"
                    min="1"
                    max="1000"
                    value={hostMaxBookingsCount}
                    onChange={(e) =>
                      setHostMaxBookingsCount(Math.max(1, parseInt(e.target.value, 10) || 1))
                    }
                    className="w-20 px-2.5 h-8.5 bg-white border border-zinc-200 rounded-md text-xs font-mono tabular-nums text-zinc-900 focus:outline-none focus:border-[#2563eb]"
                  />
                  <span className="text-xs text-zinc-700 font-medium">meetings per day</span>
                </div>
              )}

              <div className="pt-4 border-t border-zinc-200 flex justify-end">
                <button
                  type="submit"
                  disabled={savingLimits}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-4 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-medium rounded-md transition-colors duration-150 disabled:opacity-50 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{savingLimits ? 'Saving...' : 'Save Limit'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteOverrideTarget)}
        title="Remove date override?"
        description={
          deleteOverrideTarget
            ? `Your weekly schedule will apply again for ${formatDisplayDate(deleteOverrideTarget.date)}.`
            : ''
        }
        confirmLabel="Remove"
        destructive
        loading={deletingOverride}
        onConfirm={handleConfirmDeleteOverride}
        onCancel={() => setDeleteOverrideTarget(null)}
      />
    </div>
  )
}
