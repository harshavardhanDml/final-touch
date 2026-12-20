import { useState } from 'react'
import { CalendarClock } from 'lucide-react'

import type {
  SalonSchedule,
  ScheduleSettings as ScheduleValues,
} from '../api/salon'

type Props = {
  schedule: SalonSchedule
  disabled: boolean
  onSave: (settings: ScheduleValues) => Promise<boolean>
  onResume: () => Promise<boolean>
}

const days = [
  { id: 1, name: 'Mon' },
  { id: 2, name: 'Tue' },
  { id: 3, name: 'Wed' },
  { id: 4, name: 'Thu' },
  { id: 5, name: 'Fri' },
  { id: 6, name: 'Sat' },
  { id: 0, name: 'Sun' },
]

function toTime(minutes: number): string {
  if (!Number.isInteger(minutes)) return ''

  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60

  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`
}

function toMinutes(value: string): number {
  if (!value) return NaN

  const [hours, minutes] = value.split(':').map(Number)

  return hours * 60 + minutes
}

function ScheduleSettings({
  schedule,
  disabled,
  onSave,
  onResume,
}: Props) {
  const [draft, setDraft] =
    useState<ScheduleValues | null>(null)

  const [formError, setFormError] = useState('')

  const inputClass =
    'mt-2 w-full rounded-lg border border-white/10 bg-brand-dark px-4 py-3 outline-none focus:border-brand-gold'

  function editSchedule() {
    setFormError('')

    setDraft({
      scheduleEnabled: schedule.scheduleEnabled,
      openingMinute: schedule.openingMinute,
      closingMinute: schedule.closingMinute,
      breakStartMinute: schedule.breakStartMinute,
      breakEndMinute: schedule.breakEndMinute,
      workingDays: [...schedule.workingDays],
    })
  }

  function updateDraft(changes: Partial<ScheduleValues>) {
    setDraft((previous) =>
      previous ? { ...previous, ...changes } : null
    )
  }

  function toggleDay(day: number) {
    if (!draft) return

    updateDraft({
      workingDays: draft.workingDays.includes(day)
        ? draft.workingDays.filter((value) => value !== day)
        : [...draft.workingDays, day],
    })
  }

  async function saveSchedule() {
    if (!draft || disabled) return

    setFormError('')

    if (draft.openingMinute >= draft.closingMinute) {
      setFormError(
        'Closing time must be after opening time.'
      )
      return
    }

    if (draft.workingDays.length === 0) {
      setFormError('Select at least one working day.')
      return
    }

    if (
      draft.breakStartMinute !== null &&
      draft.breakEndMinute !== null &&
      (
        draft.breakStartMinute < draft.openingMinute ||
        draft.breakEndMinute > draft.closingMinute ||
        draft.breakStartMinute >= draft.breakEndMinute
      )
    ) {
      setFormError('Break must be within working hours.')
      return
    }

    const saved = await onSave(draft)

    if (saved) {
      setDraft(null)
    } else {
      setFormError(
        'Unable to save the schedule. Check the dashboard error message.'
      )
    }
  }

  return (
    <section className="mb-8 rounded-2xl border border-white/10 bg-brand-surface p-6">

      <h3 className="mb-5 flex items-center gap-3 text-xl font-semibold">
        <CalendarClock className="text-brand-gold" />
        Schedule Settings
      </h3>

      <p className="mb-3 text-sm text-brand-gold">
        {!schedule.scheduleEnabled
          ? 'Manual mode'
          : schedule.manualOverride
            ? 'Manual override active'
            : 'Automatic mode active'}
      </p>

      <p className="mb-3 text-sm text-gray-400">
        Working hours: {toTime(schedule.openingMinute)}
        {' – '}
        {toTime(schedule.closingMinute)} IST
      </p>

      <p className="mb-3 text-sm text-gray-400">
        {schedule.workingDays
          .map((id) => days.find((day) => day.id === id)?.name)
          .filter(Boolean)
          .join(', ')}
      </p>

      {schedule.breakStartMinute !== null &&
        schedule.breakEndMinute !== null && (
          <p className="mb-3 text-sm text-gray-400">
            Break: {toTime(schedule.breakStartMinute)}
            {' – '}
            {toTime(schedule.breakEndMinute)}
          </p>
        )}

      {schedule.scheduleEnabled &&
        schedule.manualOverride && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => void onResume()}
            className="mb-4 rounded-lg bg-brand-gold px-5 py-3 font-semibold text-brand-dark disabled:opacity-40"
          >
            Resume Schedule
          </button>
        )}

      {!draft ? (
        <div>
          <button
            type="button"
            disabled={disabled}
            onClick={editSchedule}
            className="rounded-lg border border-brand-gold px-5 py-3 text-brand-gold disabled:opacity-40"
          >
            Edit Schedule
          </button>
        </div>
      ) : (
        <form
          className="mt-6 space-y-5"
          onSubmit={(event) => {
            event.preventDefault()
            void saveSchedule()
          }}
        >
          <fieldset
            disabled={disabled}
            className="space-y-5"
          >

            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={draft.scheduleEnabled}
                onChange={(event) =>
                  updateDraft({
                    scheduleEnabled: event.target.checked,
                  })
                }
              />
              Enable automatic availability
            </label>

            <div className="grid gap-4 sm:grid-cols-2">

              <label>
                Opening time
                <input
                  type="time"
                  required
                  value={toTime(draft.openingMinute)}
                  onChange={(event) =>
                    updateDraft({
                      openingMinute: toMinutes(event.target.value),
                    })
                  }
                  className={inputClass}
                />
              </label>

              <label>
                Closing time
                <input
                  type="time"
                  required
                  value={toTime(draft.closingMinute)}
                  onChange={(event) =>
                    updateDraft({
                      closingMinute: toMinutes(event.target.value),
                    })
                  }
                  className={inputClass}
                />
              </label>

            </div>

            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={draft.breakStartMinute !== null}
                onChange={(event) =>
                  updateDraft(
                    event.target.checked
                      ? {
                          breakStartMinute: 780,
                          breakEndMinute: 840,
                        }
                      : {
                          breakStartMinute: null,
                          breakEndMinute: null,
                        }
                  )
                }
              />
              Enable daily break
            </label>

            {draft.breakStartMinute !== null &&
              draft.breakEndMinute !== null && (
                <div className="grid gap-4 sm:grid-cols-2">

                  <label>
                    Break starts
                    <input
                      type="time"
                      required
                      value={toTime(draft.breakStartMinute)}
                      onChange={(event) =>
                        updateDraft({
                          breakStartMinute: toMinutes(event.target.value),
                        })
                      }
                      className={inputClass}
                    />
                  </label>

                  <label>
                    Break ends
                    <input
                      type="time"
                      required
                      value={toTime(draft.breakEndMinute)}
                      onChange={(event) =>
                        updateDraft({
                          breakEndMinute: toMinutes(event.target.value),
                        })
                      }
                      className={inputClass}
                    />
                  </label>

                </div>
              )}

            <div>
              <h4 className="mb-3 text-sm font-semibold">
                Working days
              </h4>

              <div className="flex flex-wrap gap-2">
                {days.map((day) => (
                  <button
                    key={day.id}
                    type="button"
                    aria-pressed={draft.workingDays.includes(day.id)}
                    onClick={() => toggleDay(day.id)}
                    className={`rounded-lg border px-4 py-2 ${
                      draft.workingDays.includes(day.id)
                        ? 'border-brand-gold bg-brand-gold text-brand-dark'
                        : 'border-white/10 text-gray-400'
                    }`}
                  >
                    {day.name}
                  </button>
                ))}
              </div>
            </div>

            {formError && (
              <p role="alert" className="text-sm text-red-400">
                {formError}
              </p>
            )}

            <p className="text-xs text-gray-400">
              All timings are in IST. Saving an enabled
              schedule restores automatic control.
            </p>

            <div className="flex flex-wrap gap-3">

              <button
                type="submit"
                className="rounded-lg bg-brand-gold px-5 py-3 font-semibold text-brand-dark disabled:opacity-40"
              >
                Save Schedule
              </button>

              <button
                type="button"
                onClick={() => setDraft(null)}
                className="rounded-lg border border-white/10 px-5 py-3"
              >
                Cancel
              </button>

            </div>

          </fieldset>
        </form>
      )}

    </section>
  )
}

export default ScheduleSettings