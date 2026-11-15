import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { eventService } from '../services/eventService'
import type { BookingQuestion } from '../types'
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Clock,
  HelpCircle,
  Hourglass,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react'

export const EventEdit = () => {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [durationMin, setDurationMin] = useState(30)
  const [slotIntervalMin, setSlotIntervalMin] = useState<number | ''>('')
  const [limitEnabled, setLimitEnabled] = useState(false)
  const [maxBookingsCount, setMaxBookingsCount] = useState<number>(5)
  const [isActive, setIsActive] = useState(true)
  const [minNoticeMin, setMinNoticeMin] = useState(0)
  const [maxNoticeDays, setMaxNoticeDays] = useState(60)
  const [bufferBeforeMin, setBufferBeforeMin] = useState(0)
  const [bufferAfterMin, setBufferAfterMin] = useState(0)
  const [customQuestions, setCustomQuestions] = useState<BookingQuestion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const navigate = useNavigate()

  useEffect(() => {
    if (!id) return
    const fetchEvent = async () => {
      try {
        setLoading(true)
        const event = await eventService.getEventById(id)
        setName(event.name)
        setSlug(event.slug)
        setDescription(event.description || '')
        setLocation(event.location || '')
        setDurationMin(event.durationMin)
        setSlotIntervalMin(event.slotIntervalMin ?? '')
        if (event.maxBookingsCount && event.maxBookingsCount > 0) {
          setLimitEnabled(true)
          setMaxBookingsCount(event.maxBookingsCount)
        } else {
          setLimitEnabled(false)
        }
        setIsActive(event.isActive)
        setMinNoticeMin(event.minNoticeMin ?? 0)
        setMaxNoticeDays(event.maxNoticeDays ?? 60)
        setBufferBeforeMin(event.bufferBeforeMin ?? 0)
        setBufferAfterMin(event.bufferAfterMin ?? 0)
        if (event.customQuestions) {
          setCustomQuestions(
            event.customQuestions.map((q, idx) => ({
              id: q.id,
              label: q.label,
              required: q.required,
              order: q.order ?? idx,
            }))
          )
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load meeting type')
      } finally {
        setLoading(false)
      }
    }
    fetchEvent()
  }, [id])

  const durationOptions = [15, 30, 45, 60]

  const handleAddQuestion = () => {
    setCustomQuestions((prev) => [...prev, { label: '', required: false, order: prev.length }])
  }

  const handleUpdateQuestion = (index: number, field: 'label' | 'required', val: string | boolean) => {
    setCustomQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, [field]: val } : q)))
  }

  const handleRemoveQuestion = (index: number) => {
    setCustomQuestions((prev) =>
      prev.filter((_, i) => i !== index).map((q, idx) => ({ ...q, order: idx }))
    )
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!id) return
    setError('')
    setIsSubmitting(true)

    const validQuestions = customQuestions
      .map((q, idx) => ({ ...q, label: q.label.trim(), order: idx }))
      .filter((q) => q.label.length > 0)

    try {
      await eventService.updateEvent(id, {
        name,
        slug,
        description: description || undefined,
        location: location ? location.trim() : null,
        durationMin,
        slotIntervalMin: slotIntervalMin ? Number(slotIntervalMin) : null,
        maxBookingsCount: limitEnabled && maxBookingsCount > 0 ? maxBookingsCount : null,
        maxBookingsPeriod: limitEnabled && maxBookingsCount > 0 ? 'DAY' : null,
        isActive,
        minNoticeMin,
        maxNoticeDays,
        bufferBeforeMin,
        bufferAfterMin,
        customQuestions: validQuestions,
      })
      navigate('/events')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update meeting type')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!id) return
    try {
      setDeleting(true)
      await eventService.deleteEvent(id)
      navigate('/events')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete meeting type')
      setShowDeleteConfirm(false)
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-2xl space-y-6">
        <div className="h-10 w-56 bg-zinc-100 rounded animate-pulse" />
        <div className="bg-white border border-zinc-200 rounded-lg p-6 space-y-4">
          <div className="h-9 bg-zinc-100 rounded animate-pulse" />
          <div className="h-9 bg-zinc-100 rounded animate-pulse" />
          <div className="h-24 bg-zinc-100 rounded animate-pulse" />
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-3 pb-5 border-b border-zinc-200">
        <div className="flex items-center gap-3">
          <Link
            to="/events"
            className="w-8 h-8 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 flex items-center justify-center text-zinc-600 transition-colors duration-150"
            aria-label="Back to Meeting Types"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
              Edit Meeting Type
            </h1>
            <p className="text-xs text-zinc-500">
              Update meeting details, scheduling rules, and guest questions.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowDeleteConfirm(true)}
          className="h-8 px-3 rounded-md border border-red-200 bg-white hover:bg-red-50 text-red-600 text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete</span>
        </button>
      </div>

      <div className="bg-white border border-zinc-200 rounded-lg p-5 sm:p-6">
        {error && (
          <div className="mb-5 p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                Meeting Title
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 h-9 bg-white border border-zinc-200 rounded-md text-sm text-zinc-900 focus:outline-none focus:border-[#2563eb] transition-colors duration-150"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                Booking URL Slug
              </label>
              <div className="flex items-center">
                <span className="inline-flex items-center px-3 h-9 rounded-l-md border border-r-0 border-zinc-200 bg-zinc-50 text-zinc-500 text-xs font-mono">
                  /book/{user?.username || 'username'}/
                </span>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                  className="w-full px-3 h-9 bg-white border border-zinc-200 rounded-r-md text-xs font-mono text-zinc-900 focus:outline-none focus:border-[#2563eb] transition-colors duration-150"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">Duration</label>
              <div className="flex flex-wrap gap-2 mb-2.5">
                {durationOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDurationMin(opt)}
                    className={`h-8.5 px-3 rounded-md text-xs font-medium border inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer tabular-nums ${
                      durationMin === opt
                        ? 'bg-[#2563eb] border-[#2563eb] text-white'
                        : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>{opt} min</span>
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-500">Custom minutes:</span>
                <input
                  type="number"
                  min="5"
                  max="720"
                  value={durationMin}
                  onChange={(e) => setDurationMin(parseInt(e.target.value, 10) || 15)}
                  className="w-20 px-2.5 h-8 bg-white border border-zinc-200 rounded-md text-xs font-mono tabular-nums text-zinc-900 focus:outline-none focus:border-[#2563eb]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                Description (Optional)
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief summary of what this meeting is about..."
                className="w-full p-3 bg-white border border-zinc-200 rounded-md text-sm text-zinc-900 focus:outline-none focus:border-[#2563eb] transition-colors duration-150"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                Location / Meeting Link (Optional)
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Google Meet, Zoom link, Phone call, or Office"
                className="w-full px-3 h-9 bg-white border border-zinc-200 rounded-md text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#2563eb] transition-colors duration-150"
              />
            </div>
          </div>

          <div className="pt-5 border-t border-zinc-200 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                <Hourglass className="w-4 h-4 text-[#2563eb]" />
                <span>Meeting Settings</span>
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Configure notice requirements, buffers, and daily booking caps.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-zinc-700 mb-1.5 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Minimum Notice</span>
                </label>
                <select
                  value={minNoticeMin}
                  onChange={(e) => setMinNoticeMin(parseInt(e.target.value, 10))}
                  className="w-full px-3 h-9 bg-white border border-zinc-200 rounded-md text-xs text-zinc-900 focus:outline-none focus:border-[#2563eb] cursor-pointer"
                >
                  <option value={0}>Immediately (0 min)</option>
                  <option value={15}>15 minutes before</option>
                  <option value={30}>30 minutes before</option>
                  <option value={60}>1 hour before</option>
                  <option value={120}>2 hours before</option>
                  <option value={240}>4 hours before</option>
                  <option value={1440}>24 hours before (1 day)</option>
                  <option value={2880}>48 hours before (2 days)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-700 mb-1.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Booking Window (Days ahead)</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="365"
                  value={maxNoticeDays}
                  onChange={(e) => setMaxNoticeDays(parseInt(e.target.value, 10) || 1)}
                  className="w-full px-3 h-9 bg-white border border-zinc-200 rounded-md text-xs font-mono tabular-nums text-zinc-900 focus:outline-none focus:border-[#2563eb]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Buffer Before Meeting
                </label>
                <select
                  value={bufferBeforeMin}
                  onChange={(e) => setBufferBeforeMin(parseInt(e.target.value, 10))}
                  className="w-full px-3 h-9 bg-white border border-zinc-200 rounded-md text-xs text-zinc-900 focus:outline-none focus:border-[#2563eb] cursor-pointer"
                >
                  <option value={0}>No buffer</option>
                  <option value={5}>5 minutes</option>
                  <option value={10}>10 minutes</option>
                  <option value={15}>15 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Buffer After Meeting
                </label>
                <select
                  value={bufferAfterMin}
                  onChange={(e) => setBufferAfterMin(parseInt(e.target.value, 10))}
                  className="w-full px-3 h-9 bg-white border border-zinc-200 rounded-md text-xs text-zinc-900 focus:outline-none focus:border-[#2563eb] cursor-pointer"
                >
                  <option value={0}>No buffer</option>
                  <option value={5}>5 minutes</option>
                  <option value={10}>10 minutes</option>
                  <option value={15}>15 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-700 mb-1.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Start-Time Interval</span>
                </label>
                <select
                  value={slotIntervalMin === '' ? '' : slotIntervalMin}
                  onChange={(e) => {
                    const v = e.target.value
                    setSlotIntervalMin(v === '' ? '' : parseInt(v, 10))
                  }}
                  className="w-full px-3 h-9 bg-white border border-zinc-200 rounded-md text-xs text-zinc-900 focus:outline-none focus:border-[#2563eb] cursor-pointer"
                >
                  <option value="">Default (Every {durationMin} min)</option>
                  <option value={10}>Every 10 minutes</option>
                  <option value={15}>Every 15 minutes</option>
                  <option value={20}>Every 20 minutes</option>
                  <option value={30}>Every 30 minutes</option>
                  <option value={45}>Every 45 minutes</option>
                  <option value={60}>Every 60 minutes</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Daily Meeting Limit (Optional)
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-zinc-700 cursor-pointer h-9">
                  <input
                    type="checkbox"
                    checked={limitEnabled}
                    onChange={(e) => setLimitEnabled(e.target.checked)}
                    className="rounded border-zinc-300 accent-[#2563eb] cursor-pointer"
                  />
                  <span>Cap meetings per day</span>
                </label>
                {limitEnabled && (
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-xs text-zinc-500">Max</span>
                    <input
                      type="number"
                      min="1"
                      max="1000"
                      value={maxBookingsCount}
                      onChange={(e) => setMaxBookingsCount(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="w-20 px-2.5 h-8 bg-white border border-zinc-200 rounded-md text-xs font-mono tabular-nums text-zinc-900 focus:outline-none focus:border-[#2563eb]"
                    />
                    <span className="text-xs text-zinc-500">per day</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-zinc-200 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-[#2563eb]" />
                  <span>Guest Questions</span>
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Collect extra context when guests book this meeting type.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddQuestion}
                className="h-8 px-2.5 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Question</span>
              </button>
            </div>

            {customQuestions.length === 0 ? (
              <div className="p-4 rounded-md border border-dashed border-zinc-200 bg-zinc-50 text-center">
                <p className="text-xs text-zinc-500">
                  No custom questions yet. Guests will only enter their name and email.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {customQuestions.map((q, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 bg-zinc-50 border border-zinc-200 rounded-md space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-zinc-600 tabular-nums">
                        Question {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveQuestion(idx)}
                        className="w-7 h-7 rounded-md border border-zinc-200 bg-white hover:bg-red-50 hover:border-red-200 text-zinc-500 hover:text-red-600 flex items-center justify-center transition-colors duration-150 cursor-pointer"
                        title="Remove question"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={q.label}
                      onChange={(e) => handleUpdateQuestion(idx, 'label', e.target.value)}
                      placeholder="e.g. What would you like to discuss?"
                      className="w-full px-3 h-8.5 bg-white border border-zinc-200 rounded-md text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#2563eb]"
                    />
                    <label className="inline-flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={q.required}
                        onChange={(e) => handleUpdateQuestion(idx, 'required', e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-zinc-300 accent-[#2563eb]"
                      />
                      <span>Required</span>
                    </label>
                  </div>
                ))}
              </div>
            )}
          </div>

          <label className="flex items-center gap-2 pt-2 text-xs font-medium text-zinc-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-zinc-300 accent-[#2563eb] cursor-pointer"
            />
            <span>Active (allow guests to book this meeting type)</span>
          </label>

          <div className="pt-4 border-t border-zinc-200 flex items-center justify-end gap-2.5">
            <Link
              to="/events"
              className="h-9 px-4 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium inline-flex items-center justify-center transition-colors duration-150"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-9 px-4 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-medium rounded-md transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={showDeleteConfirm}
        title="Delete meeting type?"
        description={`Are you sure you want to delete "${name}"? Its booking link will stop working immediately.`}
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  )
}
