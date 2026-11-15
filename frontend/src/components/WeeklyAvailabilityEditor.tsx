import { Plus, Trash2 } from 'lucide-react'

export interface TimeInterval {
  startTime: string
  endTime: string
}

export interface DaySchedule {
  dayOfWeek: number
  dayName: string
  isEnabled: boolean
  intervals: TimeInterval[]
}

export const DAYS_CONFIG = [
  { dayOfWeek: 1, dayName: 'Monday' },
  { dayOfWeek: 2, dayName: 'Tuesday' },
  { dayOfWeek: 3, dayName: 'Wednesday' },
  { dayOfWeek: 4, dayName: 'Thursday' },
  { dayOfWeek: 5, dayName: 'Friday' },
  { dayOfWeek: 6, dayName: 'Saturday' },
  { dayOfWeek: 0, dayName: 'Sunday' },
]

export function buildDefaultSchedule(): DaySchedule[] {
  return DAYS_CONFIG.map(({ dayOfWeek, dayName }) => ({
    dayOfWeek,
    dayName,
    isEnabled: dayOfWeek >= 1 && dayOfWeek <= 5,
    intervals: [{ startTime: '09:00', endTime: '17:00' }],
  }))
}

interface WeeklyAvailabilityEditorProps {
  schedule: DaySchedule[]
  onChange: (next: DaySchedule[]) => void
}

export const WeeklyAvailabilityEditor = ({
  schedule,
  onChange,
}: WeeklyAvailabilityEditorProps) => {
  const toggleDay = (dayOfWeek: number) => {
    onChange(
      schedule.map((d) => {
        if (d.dayOfWeek !== dayOfWeek) return d
        return {
          ...d,
          isEnabled: !d.isEnabled,
          intervals:
            d.intervals.length === 0
              ? [{ startTime: '09:00', endTime: '17:00' }]
              : d.intervals,
        }
      })
    )
  }

  const addInterval = (dayOfWeek: number) => {
    onChange(
      schedule.map((d) => {
        if (d.dayOfWeek !== dayOfWeek) return d
        const lastInterval = d.intervals[d.intervals.length - 1]
        let newStart = '17:00'
        let newEnd = '18:00'
        if (lastInterval) {
          newStart = lastInterval.endTime
          const [h, m] = newStart.split(':').map(Number)
          const endH = Math.min(23, h + 1)
          newEnd = `${String(endH).padStart(2, '0')}:${String(m).padStart(2, '0')}`
        }
        return {
          ...d,
          intervals: [...d.intervals, { startTime: newStart, endTime: newEnd }],
        }
      })
    )
  }

  const removeInterval = (dayOfWeek: number, index: number) => {
    onChange(
      schedule.map((d) => {
        if (d.dayOfWeek !== dayOfWeek) return d
        const updated = d.intervals.filter((_, i) => i !== index)
        return {
          ...d,
          isEnabled: updated.length > 0,
          intervals: updated.length > 0 ? updated : [{ startTime: '09:00', endTime: '17:00' }],
        }
      })
    )
  }

  const updateInterval = (
    dayOfWeek: number,
    index: number,
    field: 'startTime' | 'endTime',
    value: string
  ) => {
    onChange(
      schedule.map((d) => {
        if (d.dayOfWeek !== dayOfWeek) return d
        const updated = d.intervals.map((inv, i) =>
          i === index ? { ...inv, [field]: value } : inv
        )
        return { ...d, intervals: updated }
      })
    )
  }

  return (
    <div className="bg-white border border-zinc-200 rounded-lg divide-y divide-zinc-200/80">
      {schedule.map((day) => (
        <div
          key={day.dayOfWeek}
          className="px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-start gap-3"
        >
          <div className="w-36 flex items-center gap-3 shrink-0 sm:pt-1.5">
            <input
              type="checkbox"
              id={`day-${day.dayOfWeek}`}
              checked={day.isEnabled}
              onChange={() => toggleDay(day.dayOfWeek)}
              className="h-4 w-4 rounded border-zinc-300 accent-[#2563eb] cursor-pointer"
            />
            <label
              htmlFor={`day-${day.dayOfWeek}`}
              className={`text-[13px] font-medium cursor-pointer select-none transition-colors duration-150 ${
                day.isEnabled ? 'text-zinc-900' : 'text-zinc-400'
              }`}
            >
              {day.dayName}
            </label>
          </div>

          <div className="flex-1">
            {!day.isEnabled ? (
              <p className="text-xs text-zinc-400 sm:pt-2">Unavailable</p>
            ) : (
              <div className="space-y-2">
                {day.intervals.map((interval, idx) => (
                  <div key={idx} className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="time"
                        value={interval.startTime}
                        onChange={(e) =>
                          updateInterval(day.dayOfWeek, idx, 'startTime', e.target.value)
                        }
                        aria-label={`${day.dayName} start time ${idx + 1}`}
                        className="h-8.5 px-2.5 bg-white border border-zinc-200 rounded-md text-xs text-zinc-900 font-mono focus:outline-none focus:border-[#2563eb] transition-colors duration-150"
                      />
                      <span className="text-zinc-400 text-xs">–</span>
                      <input
                        type="time"
                        value={interval.endTime}
                        onChange={(e) =>
                          updateInterval(day.dayOfWeek, idx, 'endTime', e.target.value)
                        }
                        aria-label={`${day.dayName} end time ${idx + 1}`}
                        className="h-8.5 px-2.5 bg-white border border-zinc-200 rounded-md text-xs text-zinc-900 font-mono focus:outline-none focus:border-[#2563eb] transition-colors duration-150"
                      />
                    </div>

                    <div className="flex items-center gap-1">
                      {day.intervals.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeInterval(day.dayOfWeek, idx)}
                          className="w-8 h-8 rounded-md border border-zinc-200 bg-white hover:bg-red-50 hover:border-red-200 text-zinc-400 hover:text-red-600 flex items-center justify-center transition-colors duration-150 cursor-pointer"
                          title="Remove interval"
                          aria-label={`Remove interval ${idx + 1} for ${day.dayName}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {idx === day.intervals.length - 1 && (
                        <button
                          type="button"
                          onClick={() => addInterval(day.dayOfWeek)}
                          className="h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 hover:text-zinc-900 text-xs font-medium inline-flex items-center gap-1 transition-colors duration-150 cursor-pointer"
                          title="Add another time interval"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add hours</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
