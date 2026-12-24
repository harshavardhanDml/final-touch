import { useEffect, useRef, useState } from 'react'

import {
  CalendarDays,
  RefreshCw,
  Loader2,
  XCircle,
  MapPin,
  CheckCircle,
  Clock,
} from 'lucide-react'

import {
  getAppointmentStatus,
  cancelAppointment,
  checkInAppointment,
} from '../api/appointments'

import type { Appointment } from '../api/appointments'

import {
  getSavedAppointments,
  saveAppointment,
} from '../utils/appointmentStorage'

import type { SavedAppointment } from '../utils/appointmentStorage'

type Props = {
  latest: SavedAppointment
}

type Action = 'checkIn' | 'cancel'

const EARLY_CHECK_IN = 15 * 60 * 1000
const GRACE_PERIOD = 10 * 60 * 1000

// Format appointment timings in Indian Standard Time
function formatAppointmentTime(value: string | number) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(new Date(value))
}

// Format queue token number
function formatToken(token: number) {
  return `#${String(token).padStart(2, '0')}`
}

function AppointmentDetails({
  booking,
}: {
  booking: SavedAppointment
}) {
  const [appointment, setAppointment] =
    useState<Appointment | null>(null)

  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')

  const [action, setAction] =
    useState<Action | null>(null)

  const [revision, setRevision] = useState(0)
  const [now, setNow] = useState(Date.now)

  const actionLock = useRef(false)

  const activeRequest =
    useRef<AbortController | null>(null)

  const id = booking.appointment.id
  const bookingKey = booking.bookingKey

  const busy = action !== null

  // Retrieve latest appointment status
  useEffect(() => {
    if (busy) return

    const controller = new AbortController()
    activeRequest.current = controller

    let timer: number | undefined

    async function loadAppointment() {
      try {
        const data = await getAppointmentStatus(
          id,
          bookingKey,
          controller.signal
        )

        if (
          controller.signal.aborted ||
          actionLock.current
        ) {
          return
        }

        setAppointment(data)
        setNow(Date.now())
        setLoadError('')
      } catch (err) {
        if (controller.signal.aborted) return

        setLoadError(
          err instanceof Error
            ? err.message
            : 'Unable to retrieve appointment'
        )
      }

      if (!controller.signal.aborted) {
        timer = window.setTimeout(
          loadAppointment,
          15000
        )
      }
    }

    void loadAppointment()

    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [id, bookingKey, revision, busy])

  // Update check-in availability automatically
  useEffect(() => {
    if (appointment?.status !== 'Booked') return

    const interval = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)

    return () => {
      window.clearInterval(interval)
    }
  }, [appointment?.status])

  // Calculate check-in window
  const startTime = appointment
    ? Date.parse(appointment.startsAt)
    : 0

  const checkInOpens = startTime - EARLY_CHECK_IN
  const checkInCloses = startTime + GRACE_PERIOD

  const isBooked =
    appointment?.status === 'Booked'

  const isEarly =
    isBooked && now < checkInOpens

  const canCheckIn =
    isBooked &&
    now >= checkInOpens &&
    now < checkInCloses

  const isExpired =
    isBooked && now >= checkInCloses

  const canCancel =
    appointment?.status === 'Booked' ||
    appointment?.status === 'CheckedIn'

  // Handle check-in and cancellation
  async function handleAction(type: Action) {
    if (
      !appointment ||
      actionLock.current ||
      loadError
    ) {
      return
    }

    if (type === 'checkIn') {
      const currentTime = Date.now()

      if (
        !isBooked ||
        currentTime < checkInOpens ||
        currentTime >= checkInCloses
      ) {
        setNow(currentTime)
        return
      }
    }

    if (type === 'cancel') {
      if (!canCancel) return

      const confirmed = window.confirm(
        `Cancel appointment #${id}?`
      )

      if (!confirmed) return
    }

    actionLock.current = true
    activeRequest.current?.abort()

    setAction(type)
    setActionError('')

    try {
      const updated =
        type === 'checkIn'
          ? await checkInAppointment(id, bookingKey)
          : await cancelAppointment(id, bookingKey)

      setAppointment(updated)

      saveAppointment({
        appointment: updated,
        bookingKey,
      })
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Unable to update appointment'
      )
    } finally {
      actionLock.current = false
      setAction(null)
      setRevision((previous) => previous + 1)
    }
  }

  return (
    <div className="mt-5 rounded-xl border border-white/10 bg-brand-dark p-6 text-left">

      {/* Booking header */}
      <div className="mb-5 flex items-center justify-between">

        <h4 className="font-semibold text-brand-gold">
          Booking #{id}
        </h4>

        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setActionError('')
            setRevision((previous) => previous + 1)
          }}
          className="flex items-center gap-2 text-sm text-brand-gold disabled:opacity-40"
        >
          <RefreshCw size={16} />
          Refresh
        </button>

      </div>

      {/* Error messages */}
      {(loadError || actionError) && (
        <p
          role="alert"
          className="mb-4 text-sm text-red-400"
        >
          {loadError || actionError}
        </p>
      )}

      {/* Loading */}
      {!appointment && !loadError && (
        <div className="flex items-center gap-3 text-gray-400">
          <Loader2
            size={20}
            className="animate-spin"
          />
          Checking appointment...
        </div>
      )}

      {appointment && (
        <>
          {/* Appointment information */}
          <div className="space-y-4">

            <div className="flex justify-between gap-4">
              <span className="text-gray-400">
                Service
              </span>

              <span className="text-right">
                {appointment.service}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-gray-400">
                Appointment
              </span>

              <span className="text-right">
                {formatAppointmentTime(
                  appointment.startsAt
                )}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-400">
                Duration
              </span>

              <span>
                {appointment.duration} min
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-400">
                Status
              </span>

              <span
                aria-live="polite"
                className={
                  appointment.status === 'Cancelled'
                    ? 'text-red-400'
                    : appointment.status === 'NoShow'
                      ? 'text-yellow-400'
                      : 'text-green-400'
                }
              >
                {appointment.status === 'CheckedIn'
                  ? 'Checked In'
                  : appointment.status === 'NoShow'
                    ? 'No Show'
                    : appointment.status}
              </span>
            </div>

            <div className="flex justify-between border-t border-white/10 pt-4">
              <span>Total Price</span>

              <span className="text-xl font-bold text-brand-gold">
                &#8377;{appointment.price}
              </span>
            </div>

          </div>

          {/* Before check-in opens */}
          {isEarly && (
            <div className="mt-6 rounded-xl border border-brand-gold/20 bg-brand-gold/5 p-4">

              <div className="flex items-center gap-2 font-medium text-brand-gold">
                <Clock size={18} />
                Check-in opens soon
              </div>

              <p className="mt-2 text-sm text-gray-300">
                {formatAppointmentTime(checkInOpens)} IST
              </p>

              <p className="mt-2 text-xs text-gray-400">
                You can check in 15 minutes before
                your appointment.
              </p>

            </div>
          )}

          {/* Customer check-in button */}
          {canCheckIn && (
            <div className="mt-6">

              <button
                type="button"
                disabled={busy || Boolean(loadError)}
                onClick={() => handleAction('checkIn')}
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-brand-gold px-5 py-4 font-bold text-brand-dark transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {action === 'checkIn' ? (
                  <>
                    <Loader2
                      size={20}
                      className="animate-spin"
                    />
                    Checking in...
                  </>
                ) : (
                  <>
                    <MapPin size={20} />
                    I&apos;m Here
                  </>
                )}
              </button>

              <p className="mt-3 text-center text-xs text-gray-400">
                Tap only after arriving at the salon.
              </p>

              <p className="mt-2 text-center text-xs text-gray-400">
                Check in before{' '}
                {formatAppointmentTime(checkInCloses)} IST.
              </p>

            </div>
          )}

          {/* Expired check-in window */}
          {isExpired && (
            <div className="mt-6 rounded-xl border border-yellow-500/30 bg-yellow-500/5 p-4">

              <p className="font-medium text-yellow-400">
                Check-in time has expired
              </p>

              <p className="mt-2 text-sm text-gray-400">
                Please contact the barber or check
                the live queue.
              </p>

              <a
                href="#queue"
                className="mt-3 inline-block text-sm text-brand-gold"
              >
                View Live Queue
              </a>

            </div>
          )}

          {/* Successful customer check-in */}
          {appointment.status === 'CheckedIn' && (
            <div
              role="status"
              className="mt-6 rounded-xl border border-green-500/30 bg-green-500/5 p-5 text-center"
            >

              <CheckCircle
                size={32}
                className="mx-auto text-green-400"
              />

              <p className="mt-3 font-semibold text-green-400">
                Checked in successfully
              </p>

              {appointment.queueToken != null && (
                <>
                  <p className="mt-4 text-sm text-gray-400">
                    Your queue token
                  </p>

                  <p className="mt-2 text-4xl font-bold text-brand-gold">
                    {formatToken(appointment.queueToken)}
                  </p>
                </>
              )}

              <p className="mt-3 text-sm text-gray-400">
                Please wait for the barber to call
                your token.
              </p>

              <a
                href="#queue"
                className="mt-4 inline-block font-medium text-brand-gold"
              >
                View Live Queue
              </a>

            </div>
          )}

          {/* Service in progress */}
          {appointment.status === 'Serving' && (
            <div className="mt-6 rounded-xl border border-green-500/30 bg-green-500/5 p-5 text-center">

              <p className="font-semibold text-green-400">
                Your service is in progress
              </p>

              {appointment.queueToken != null && (
                <p className="mt-3 text-3xl font-bold text-brand-gold">
                  {formatToken(appointment.queueToken)}
                </p>
              )}

            </div>
          )}

          {/* Completed appointment */}
          {appointment.status === 'Completed' && (
            <div className="mt-6 rounded-xl border border-green-500/30 bg-green-500/5 p-5 text-center">

              <CheckCircle
                size={30}
                className="mx-auto text-green-400"
              />

              <p className="mt-3 font-semibold text-green-400">
                Service completed
              </p>

              <p className="mt-2 text-sm text-gray-400">
                Thank you for visiting Final Touch!
              </p>

            </div>
          )}

          {/* Missed appointment */}
          {appointment.status === 'NoShow' && (
            <p className="mt-5 text-center text-sm text-yellow-400">
              You missed this appointment.
              Please book another available slot.
            </p>
          )}

          {/* Cancel appointment */}
          {canCancel && (
            <button
              type="button"
              disabled={busy || Boolean(loadError)}
              onClick={() => handleAction('cancel')}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg border border-red-500/40 px-5 py-3 text-red-400 transition hover:bg-red-500/10 disabled:opacity-40"
            >
              {action === 'cancel' ? (
                <>
                  <Loader2
                    size={18}
                    className="animate-spin"
                  />
                  Cancelling...
                </>
              ) : (
                <>
                  <XCircle size={18} />
                  Cancel Appointment
                </>
              )}
            </button>
          )}

          {appointment.status === 'Cancelled' && (
            <p className="mt-5 text-center text-sm text-red-400">
              This appointment has been cancelled.
            </p>
          )}
        </>
      )}

    </div>
  )
}

function MyAppointments({ latest }: Props) {
  const [bookings] = useState(() => [
    latest,
    ...getSavedAppointments()
      .filter(
        (item) =>
          item.appointment.id !== latest.appointment.id
      )
      .reverse(),
  ])

  const [selectedId, setSelectedId] = useState(
    latest.appointment.id
  )

  const selectedBooking =
    bookings.find(
      (item) => item.appointment.id === selectedId
    ) ?? latest

  return (
    <div className="mx-auto max-w-lg">

      <h3 className="mb-6 flex items-center justify-center gap-3 text-2xl font-bold text-brand-gold">
        <CalendarDays size={26} />
        My Appointments
      </h3>

      {bookings.length > 1 && (
        <select
          aria-label="Select appointment"
          value={selectedId}
          onChange={(event) =>
            setSelectedId(Number(event.target.value))
          }
          className="w-full rounded-lg border border-white/10 bg-brand-dark px-4 py-3"
        >
          {bookings.map((item) => (
            <option
              key={item.appointment.id}
              value={item.appointment.id}
            >
              #{item.appointment.id} &mdash; {item.appointment.service}
            </option>
          ))}
        </select>
      )}

      <AppointmentDetails
        key={selectedBooking.appointment.id}
        booking={selectedBooking}
      />

    </div>
  )
}

export default MyAppointments