import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { BrandLogo } from '../components/BrandLogo'
import {
  WeeklyAvailabilityEditor,
  buildDefaultSchedule,
  type DaySchedule,
} from '../components/WeeklyAvailabilityEditor'
import { availabilityService } from '../services/availabilityService'
import { getTimezoneOptions } from '../utils/timezones'
import { AlertCircle, ArrowRight, Check, Globe, LogOut } from 'lucide-react'

export const OnboardingAvailability = () => {
  const { user, refreshUser, logout } = useAuth()
  const navigate = useNavigate()

  const [schedule, setSchedule] = useState<DaySchedule[]>(() => buildDefaultSchedule())
  const [timezone, setTimezone] = useState(() => {
    if (user?.timezone && user.timezone !== 'UTC') return user.timezone
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || user?.timezone || 'UTC'
    } catch {
      return user?.timezone || 'UTC'
    }
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const timezoneOptions = useMemo(() => getTimezoneOptions(timezone), [timezone])

  const enabledDaysCount = schedule.filter((d) => d.isEnabled).length

  const handleSave = async () => {
    setError('')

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

    if (flattenedRules.length === 0) {
      setError('Please enable at least one weekday and time interval before continuing.')
      return
    }

    setSaving(true)
    try {
      await availabilityService.setAvailability(flattenedRules, timezone)
      await refreshUser()
      navigate('/events', { replace: true, state: { availabilitySaved: true } })
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message)
      } else {
        setError('Failed to save availability. Please check your time intervals.')
      }
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex flex-col">
      <header className="h-14 bg-white border-b border-zinc-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <BrandLogo size="sm" />
        <button
          type="button"
          onClick={handleLogout}
          className="h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 hover:text-zinc-900 text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign out</span>
        </button>
      </header>

      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
        {/* Progress Steps */}
        <ol className="flex items-center gap-2 text-xs mb-8" aria-label="Onboarding progress">
          <li className="inline-flex items-center gap-1.5 text-zinc-500">
            <span className="w-5 h-5 rounded-full bg-[#eff6ff] border border-[#bfdbfe] text-[#2563eb] flex items-center justify-center">
              <Check className="w-3 h-3" />
            </span>
            <span className="hidden sm:inline font-medium">Account</span>
          </li>
          <li className="w-8 h-px bg-zinc-300" aria-hidden="true" />
          <li className="inline-flex items-center gap-1.5 text-zinc-900">
            <span className="w-5 h-5 rounded-full bg-[#2563eb] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
              2
            </span>
            <span className="font-semibold">Set availability</span>
          </li>
          <li className="w-8 h-px bg-zinc-200" aria-hidden="true" />
          <li className="inline-flex items-center gap-1.5 text-zinc-400">
            <span className="w-5 h-5 rounded-full border border-zinc-300 text-zinc-400 text-[10px] font-medium flex items-center justify-center tabular-nums">
              3
            </span>
            <span className="hidden sm:inline">Meeting types</span>
          </li>
        </ol>

        <div className="mb-6">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-900">
            Set your availability
          </h1>
          <p className="text-sm text-zinc-500 mt-1.5">
            Choose the days and hours when people can book meetings with you. You can update this anytime or add date-specific overrides later.
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-5">
          {/* Timezone Selector */}
          <div className="bg-white border border-zinc-200 rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Globe className="w-4 h-4 text-zinc-500 mt-0.5 shrink-0" />
              <div>
                <label
                  htmlFor="onboarding-timezone"
                  className="text-[13px] font-medium text-zinc-900 block"
                >
                  Timezone
                </label>
                <p className="text-xs text-zinc-500">
                  Available slots are calculated in this timezone.
                </p>
              </div>
            </div>
            <select
              id="onboarding-timezone"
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

          {/* Weekly Hours */}
          <WeeklyAvailabilityEditor schedule={schedule} onChange={setSchedule} />

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
            <p className="text-xs text-zinc-500 tabular-nums">
              {enabledDaysCount === 0
                ? 'Select at least one day to continue.'
                : `${enabledDaysCount} ${enabledDaysCount === 1 ? 'day' : 'days'} active each week`}
            </p>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || enabledDaysCount === 0}
              className="h-9 px-5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-medium rounded-md inline-flex items-center justify-center gap-2 transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>{saving ? 'Saving availability...' : 'Save & continue'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
