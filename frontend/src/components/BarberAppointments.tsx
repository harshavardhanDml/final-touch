import { useEffect, useState } from 'react'

import {
  CalendarDays,
  Clock,
  Scissors,
  Loader2,
  RefreshCw,
} from 'lucide-react'

import { getBarberAppointments } from '../api/appointments'

import type { Appointment } from '../api/appointments'

const DAY_MS = 24 * 60 * 60 * 1000
const IST_OFFSET_MS = 330 * 60 * 1000
const REFRESH_INTERVAL = 15000
const BOOKING_DAYS = 14

// Get current calendar day in IST
function currentISTDay() {
  return Math.floor(
    (Date.now() + IST_OFFSET_MS) / DAY_MS
  )
}

// Convert calendar day into YYYY-MM-DD
function formatDate(day: number) {
  return new Date(day * DAY_MS)
    .toISOString()
    .slice(0, 10)
}

// Validate appointment date range
function isValidAppointmentDate(
  date: string,
  today: number
) {
  return (
    date >= formatDate(today) &&
    date <= formatDate(today + BOOKING_DAYS)
  )
}

// Format appointment timings
function formatTime(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(new Date(value))
}

// Appointment status colours
const statusColors = {
  Booked: 'bg-blue-500/10 text-blue-400',
  CheckedIn: 'bg-yellow-500/10 text-yellow-400',
  Serving: 'bg-green-500/10 text-green-400',
  Completed: 'bg-gray-500/10 text-gray-400',
  Cancelled: 'bg-red-500/10 text-red-400',
  NoShow: 'bg-orange-500/10 text-orange-400',
}

function AppointmentList({ date }: { date: string }) {
  const [appointments, setAppointments] =
    useState<Appointment[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)

  // Retrieve appointments automatically
  useEffect(() => {
    const controller = new AbortController()

    let timer: number | undefined

    // Prevent requests for outdated dates
    function isCurrentRequest() {
      return (
        !controller.signal.aborted &&
        isValidAppointmentDate(
          date,
          currentISTDay()
        )
      )
    }

    async function loadAppointments() {
      if (!isCurrentRequest()) return

      try {
        const data = await getBarberAppointments(
          date,
          controller.signal
        )

        if (!isCurrentRequest()) return

        setAppointments(data)
        setError('')
      } catch (err) {
        if (!isCurrentRequest()) return

        setError(
          err instanceof Error
            ? err.message
            : 'Unable to retrieve appointments'
        )
      } finally {
        if (isCurrentRequest()) {
          setLoading(false)

          timer = window.setTimeout(
            loadAppointments,
            REFRESH_INTERVAL
          )
        }
      }
    }

    void loadAppointments()

    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [date, revision])

  // Manually refresh appointments
  function handleRefresh() {
    setLoading(true)
    setError('')
    setRevision((previous) => previous + 1)
  }

  return (
    <div>

      {/* Appointment summary */}
      <div className="mb-5 flex items-center justify-between">

        <p className="text-sm text-gray-400">
          Total Appointments:{' '}

          <span className="font-semibold text-brand-gold">
            {loading || error
              ? '\u2014'
              : appointments.length}
          </span>
        </p>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          className="flex items-center gap-2 text-sm text-brand-gold disabled:opacity-40"
        >
          <RefreshCw
            size={16}
            className={loading ? 'animate-spin' : ''}
          />
          Refresh
        </button>

      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center gap-3 py-8 text-gray-400">

          <Loader2
            size={22}
            className="animate-spin"
          />

          Loading appointments...
        </div>
      )}

      {/* Error message */}
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-400"
        >
          {error}
        </p>
      )}

      {/* Empty appointment list */}
      {!loading &&
        !error &&
        appointments.length === 0 && (
          <div className="py-10 text-center text-gray-400">

            <CalendarDays
              size={36}
              className="mx-auto mb-4 opacity-50"
            />

            No appointments for this date.
          </div>
        )}

      {/* Appointment records */}
      {!loading && !error && (
        <div className="divide-y divide-white/10">

          {appointments.map((appointment) => (
            <div
              key={appointment.id}
              className="flex flex-wrap items-center justify-between gap-5 py-5"
            >

              <div className="flex items-center gap-4">

                <div className="rounded-xl bg-brand-gold/10 p-4 text-brand-gold">
                  <Scissors size={24} />
                </div>

                <div>

                  <h4 className="font-semibold">
                    {appointment.service}
                  </h4>

                  <p className="mt-1 text-xs text-gray-400">
                    Booking #{appointment.id}
                  </p>

                  {/* Appointment timings */}
                  <p className="mt-2 flex items-center gap-2 text-sm text-brand-gold">

                    <Clock size={15} />

                    {formatTime(appointment.startsAt)}

                    {' \u2013 '}

                    {formatTime(appointment.endsAt)}

                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    {appointment.duration} min
                  </p>

                  {/* Linked queue token */}
                  {appointment.queueToken != null && (
                    <p className="mt-2 text-xs font-medium text-brand-gold">
                      Queue Token #
                      {String(
                        appointment.queueToken
                      ).padStart(2, '0')}
                    </p>
                  )}

                </div>
              </div>

              {/* Price and status */}
              <div className="flex items-center gap-5">

                <span className="text-lg font-bold text-brand-gold">
                  &#8377;{appointment.price}
                </span>

                <span
                  className={`rounded-full px-4 py-2 text-xs font-semibold ${
                    statusColors[appointment.status]
                  }`}
                >
                  {appointment.status === 'CheckedIn'
                    ? 'Checked In'
                    : appointment.status === 'NoShow'
                      ? 'No Show'
                      : appointment.status}
                </span>

              </div>
            </div>
          ))}

        </div>
      )}

    </div>
  )
}

function BarberAppointments() {
  const [today, setToday] = useState(currentISTDay)

  const [selectedDate, setSelectedDate] =
    useState('')

  // Automatically update calendar at midnight IST
  useEffect(() => {
    let midnightTimer: number | undefined

    function scheduleMidnightUpdate() {
      const currentTime =
        Date.now() + IST_OFFSET_MS

      const remainingTime =
        DAY_MS - (currentTime % DAY_MS)

      midnightTimer = window.setTimeout(
        synchronizeDate,
        remainingTime + 100
      )
    }

    function synchronizeDate() {
      window.clearTimeout(midnightTimer)

      const updatedDay = currentISTDay()

      setToday(updatedDay)

      // Preserve valid future date selections
      setSelectedDate((previous) => {
        if (
          previous &&
          isValidAppointmentDate(
            previous,
            updatedDay
          )
        ) {
          return previous
        }

        return ''
      })

      scheduleMidnightUpdate()
    }

    // Synchronize after returning to the browser
    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        synchronizeDate()
      }
    }

    scheduleMidnightUpdate()

    window.addEventListener(
      'focus',
      synchronizeDate
    )

    window.addEventListener(
      'pageshow',
      synchronizeDate
    )

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    )

    return () => {
      window.clearTimeout(midnightTimer)

      window.removeEventListener(
        'focus',
        synchronizeDate
      )

      window.removeEventListener(
        'pageshow',
        synchronizeDate
      )

      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      )
    }
  }, [])

  const minimumDate = formatDate(today)

  const maximumDate = formatDate(
    today + BOOKING_DAYS
  )

  // Use today's date if the selected date expires
  const activeDate =
    selectedDate &&
    isValidAppointmentDate(selectedDate, today)
      ? selectedDate
      : minimumDate

  return (
    <section className="mb-8 rounded-2xl border border-white/10 bg-brand-surface p-6">

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

        <h3 className="flex items-center gap-3 text-xl font-semibold">

          <CalendarDays
            size={24}
            className="text-brand-gold"
          />

          Appointment Bookings

        </h3>

        <div className="flex flex-wrap items-center gap-3">

          {/* Return to today's appointments */}
          <button
            type="button"
            onClick={() => {
              setToday(currentISTDay())
              setSelectedDate('')
            }}
            className="rounded-lg border border-brand-gold/30 px-4 py-3 text-sm font-medium text-brand-gold transition hover:bg-brand-gold/10"
          >
            Today
          </button>

          {/* Appointment date selector */}
          <input
            type="date"
            aria-label="Select appointment date"
            value={activeDate}
            min={minimumDate}
            max={maximumDate}
            onChange={(event) =>
              setSelectedDate(event.target.value)
            }
            className="rounded-lg border border-white/10 bg-brand-dark px-4 py-3 text-brand-ivory outline-none scheme-dark focus:border-brand-gold"
          />

        </div>
      </div>

      <AppointmentList
        key={activeDate}
        date={activeDate}
      />

    </section>
  )
}

export default BarberAppointments