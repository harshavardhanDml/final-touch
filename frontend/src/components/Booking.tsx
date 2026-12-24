import MyAppointments from './MyAppointments'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'

import {
  CalendarDays,
  Clock,
  User,
  Phone,
  Scissors,
  Loader2,
  RefreshCw,
} from 'lucide-react'

import { getServices } from '../api/services'
import type { Service } from '../api/services'

import {
  createAppointment,
  getAppointmentSlots,
  AppointmentApiError,
} from '../api/appointments'

import type { AppointmentSlot } from '../api/appointments'

import {
  getSavedAppointments,
  saveAppointment,
} from '../utils/appointmentStorage'

import type { SavedAppointment } from '../utils/appointmentStorage'

type SlotResult = {
  key: string
  slots: AppointmentSlot[]
  error: string
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(new Date(value))
}
function getSlotHour(value: string): number {
  return new Date(
    new Date(value).getTime() + 330 * 60 * 1000
  ).getUTCHours()
}

function formatHour(hour: number): string {
  return `${hour % 12 || 12}:00 ${hour < 12 ? 'AM' : 'PM'}`
}


function getBookingDate(daysAhead = 0) {
  const milliseconds =
    Date.now() +
    330 * 60 * 1000 +
    daysAhead * 24 * 60 * 60 * 1000

  return new Date(milliseconds)
    .toISOString()
    .slice(0, 10)
}

function Booking() {
  const [services, setServices] = useState<Service[]>([])
  const [serviceLoading, setServiceLoading] = useState(true)
  const [serviceError, setServiceError] = useState('')

  const [serviceId, setServiceId] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [selectedHour, setSelectedHour] =
  useState<number | null>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')

  const [revision, setRevision] = useState(0)
  const [slotResult, setSlotResult] =
    useState<SlotResult | null>(null)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const [receipt, setReceipt] =
    useState<SavedAppointment | null>(() => {
      const saved = getSavedAppointments()
      return saved[saved.length - 1] ?? null
    })

  const [savedLocally, setSavedLocally] = useState(true)

  const bookingLock = useRef(false)

  const selectedService = services.find(
    (item) => String(item.id) === serviceId
  )

  const slotKey = `${serviceId}:${date}:${revision}`

  const currentSlotResult =
    slotResult?.key === slotKey ? slotResult : null

const timeSlots = currentSlotResult?.slots ?? []
const availableHours = [
  ...new Set(
    timeSlots.map((slot) =>
      getSlotHour(slot.startsAt)
    )
  ),
].sort((a, b) => a - b)

const displayedHour =
  selectedHour !== null &&
  availableHours.includes(selectedHour)
    ? selectedHour
    : availableHours[0]

const displayedSlots = timeSlots.filter(
  (slot) => getSlotHour(slot.startsAt) === displayedHour
)
  const loadingSlots =
    Boolean(serviceId && date) && !currentSlotResult

  const inputClass =
    'w-full rounded-lg border border-white/10 bg-brand-dark px-4 py-3 text-brand-ivory outline-none focus:border-brand-gold'

  // Load service information from PostgreSQL
  useEffect(() => {
    let active = true

    getServices()
      .then((data) => {
        if (active) setServices(data)
      })
      .catch((err: unknown) => {
        if (active) {
          setServiceError(
            err instanceof Error
              ? err.message
              : 'Unable to load services'
          )
        }
      })
      .finally(() => {
        if (active) setServiceLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  // Retrieve slots when service or date changes
  useEffect(() => {
    if (!serviceId || !date) return

    const controller = new AbortController()

    getAppointmentSlots(
      Number(serviceId),
      date,
      controller.signal
    )
      .then((slots) => {
        if (!controller.signal.aborted) {
          setSlotResult({
            key: slotKey,
            slots,
            error: '',
          })
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setSlotResult({
            key: slotKey,
            slots: [],
            error:
              err instanceof Error
                ? err.message
                : 'Unable to load time slots',
          })
        }
      })

    return () => controller.abort()
  }, [serviceId, date, slotKey])

  function refreshSlots() {
    setTime('')
    setRevision((previous) => previous + 1)
  }

  // Confirm a real appointment
  async function handleBooking(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    if (
      bookingLock.current ||
      !selectedService ||
      !date ||
      !time ||
      !timeSlots.some((slot) => slot.startsAt === time)
    ) {
      return
    }

    if (
      !name.trim() ||
      name.trim().length > 100 ||
      !/^[6-9]\d{9}$/.test(phone)
    ) {
      setError('Enter a valid name and mobile number.')
      return
    }

    bookingLock.current = true

    setSubmitting(true)
    setError('')

    try {
      const result = await createAppointment({
        serviceId: selectedService.id,
        date,
        startsAt: time,
        name: name.trim(),
        phone,
      })

      const booking = {
        appointment: result.appointment,
        bookingKey: result.bookingKey,
      }

      setSavedLocally(saveAppointment(booking))
      setReceipt(booking)

    } catch (err) {
      if (
        err instanceof AppointmentApiError &&
        err.status === 409
      ) {
        setError(
          'This slot is no longer available. Please choose another time.'
        )

        // Preserve customer details and refresh timings
        refreshSlots()
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to confirm appointment'
        )
      }
    } finally {
      bookingLock.current = false
      setSubmitting(false)
    }
  }

  function resetBooking() {
    setServiceId('')
    setSelectedHour(null)
    setDate('')
    setTime('')
    setName('')
    setPhone('')
    setError('')
    setReceipt(null)
    setSavedLocally(true)
    setRevision((previous) => previous + 1)
  }

  return (
    <section
      id="booking"
      className="scroll-mt-20 bg-brand-dark px-6 py-20"
    >
      <div className="mx-auto max-w-5xl">

        <div className="mb-12 text-center">
          <p className="mb-4 text-xs uppercase tracking-[0.35em] text-brand-gold">
            Reserve your time
          </p>

          <h2 className="text-4xl font-bold md:text-5xl">
            Book an{' '}
            <span className="text-brand-gold">
              Appointment
            </span>
          </h2>

          <p className="mt-4 text-gray-400">
            Choose your service and available time.
          </p>
        </div>

        {receipt ? (

          <div className="rounded-2xl border border-brand-gold/30 bg-brand-surface p-8 text-center">
<MyAppointments
  key={receipt.appointment.id}
  latest={receipt}
/>

            {!savedLocally && (
              <div className="mt-5 text-sm text-yellow-400">
                Your booking succeeded, but browser storage
                is unavailable. Save this private key securely.
                <input
                  readOnly
                  value={receipt.bookingKey}
                  className={`${inputClass} mt-3`}
                  aria-label="Private booking key"
                />
              </div>
            )}

            <p className="mt-6 text-sm text-gray-400">
              Please arrive on time. Actual service start
              may be affected by ongoing services.
            </p>

            <button
              type="button"
              onClick={resetBooking}
              className="mt-8 rounded-lg bg-brand-gold px-8 py-3 font-semibold text-brand-dark"
            >
              Make Another Booking
            </button>

          </div>

        ) : (

          <form
            onSubmit={handleBooking}
            className="rounded-2xl border border-white/10 bg-brand-surface p-6 md:p-10"
          >

            <fieldset disabled={submitting}>

              {/* Service selection */}
              <div className="mb-8">
                <label
                  htmlFor="booking-service"
                  className="mb-3 flex items-center gap-2 font-medium"
                >
                  <Scissors size={18} className="text-brand-gold" />
                  Select Service
                </label>

                <select
                  id="booking-service"
                  required
                  value={serviceId}
                  disabled={serviceLoading}
                  onChange={(event) => {
                    setServiceId(event.target.value)
                    setError('')
                    refreshSlots()
                  }}
                  className={inputClass}
                >
                  <option value="">
                    {serviceLoading
                      ? 'Loading services...'
                      : 'Choose a service'}
                  </option>

                  {services.map((service) => (
                    <option
                      key={service.id}
                      value={service.id}
                    >
                      {service.name} — ₹{service.price}
                    </option>
                  ))}
                </select>

                {serviceError && (
                  <p className="mt-3 text-sm text-red-400">
                    {serviceError}
                  </p>
                )}
              </div>

              {/* Date selection */}
              <div className="mb-8">
                <label
                  htmlFor="booking-date"
                  className="mb-3 flex items-center gap-2 font-medium"
                >
                  <CalendarDays size={18} className="text-brand-gold" />
                  Select Date
                </label>

                <input
                  id="booking-date"
                  type="date"
                  required
                  min={getBookingDate()}
                  max={getBookingDate(14)}
                  value={date}
                  onChange={(event) => {
                    setDate(event.target.value)
                    setError('')
                    refreshSlots()
                  }}
                  className={`${inputClass} scheme-dark`}
                />
              </div>

              {/* Available time slots */}
              <div className="mb-8">

                <div className="mb-3 flex items-center justify-between gap-3">

                  <p className="flex items-center gap-2 font-medium">
                    <Clock size={18} className="text-brand-gold" />
                    Available Time Slots
                  </p>

                  {serviceId && date && (
                    <button
                      type="button"
                      onClick={refreshSlots}
                      disabled={loadingSlots}
                      className="flex items-center gap-2 text-sm text-brand-gold disabled:opacity-40"
                    >
                      <RefreshCw size={16} />
                      Refresh
                    </button>
                  )}

                </div>

                {!serviceId || !date ? (
                  <p className="text-sm text-gray-400">
                    Select a service and date first.
                  </p>
                ) : loadingSlots ? (
                  <div className="flex items-center gap-3 text-gray-400">
                    <Loader2
                      size={20}
                      className="animate-spin"
                    />
                    Checking availability...
                  </div>
                ) : currentSlotResult?.error ? (
                  <p className="text-sm text-red-400">
                    {currentSlotResult.error}
                  </p>
                ) : timeSlots.length === 0 ? (
                  <div className="rounded-lg border border-white/10 p-4">
                    <p className="text-gray-400">
                      No slots available. Try another date.
                    </p>
                    <a
                      href="#queue"
                      className="mt-2 block text-brand-gold"
                    >
                      Check the live queue
                    </a>
                  </div>
                ) : (
                  <div className="space-y-4">

  <div className="max-w-xs">
    <label
      htmlFor="booking-hour"
      className="mb-2 block text-sm text-gray-400"
    >
      Choose an hour
    </label>

    <select
      id="booking-hour"
      value={displayedHour ?? ''}
      onChange={(event) => {
        setSelectedHour(Number(event.target.value))
        setTime('')
      }}
      className={inputClass}
    >
      {availableHours.map((hour) => (
        <option key={hour} value={hour}>
          {formatHour(hour)}
          {' – '}
          {formatHour((hour + 1) % 24)}
        </option>
      ))}
    </select>
  </div>

  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">

    {displayedSlots.map((slot) => (
      <button
        key={slot.startsAt}
        type="button"
        aria-pressed={time === slot.startsAt}
        onClick={() => setTime(slot.startsAt)}
        className={`rounded-lg border px-3 py-3 text-sm transition ${
          time === slot.startsAt
            ? 'border-brand-gold bg-brand-gold font-semibold text-brand-dark'
            : 'border-white/10 bg-brand-dark hover:border-brand-gold'
        }`}
      >
        {formatTime(slot.startsAt)}
      </button>
    ))}

  </div>

  <p className="text-xs text-gray-400">
    {displayedSlots.length} available timings in this hour
  </p>

</div>
)}
</div>
              {/* Customer details */}
              <div className="grid gap-6 md:grid-cols-2">

                <div>
                  <label
                    htmlFor="booking-name"
                    className="mb-3 flex items-center gap-2"
                  >
                    <User size={18} className="text-brand-gold" />
                    Full Name
                  </label>

                  <input
                    id="booking-name"
                    type="text"
                    required
                    maxLength={100}
                    placeholder="Enter your name"
                    value={name}
                    onChange={(event) =>
                      setName(event.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="booking-phone"
                    className="mb-3 flex items-center gap-2"
                  >
                    <Phone size={18} className="text-brand-gold" />
                    Mobile Number
                  </label>

                  <input
                    id="booking-phone"
                    type="tel"
                    required
                    inputMode="numeric"
                    pattern="[6-9][0-9]{9}"
                    maxLength={10}
                    placeholder="10-digit mobile number"
                    value={phone}
                    onChange={(event) =>
                      setPhone(event.target.value)
                    }
                    className={inputClass}
                  />
                </div>

              </div>

              {/* Booking summary */}
              {selectedService && (
                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-brand-gold/20 bg-brand-gold/5 p-5">

                  <div>
                    <p className="text-sm text-gray-400">
                      Selected Service
                    </p>

                    <p className="mt-1 font-semibold">
                      {selectedService.name}
                    </p>

                    <p className="mt-1 text-sm text-gray-400">
                      {selectedService.duration} min
                    </p>
                  </div>

                  <p className="text-3xl font-bold text-brand-gold">
                    ₹{selectedService.price}
                  </p>

                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
                >
                  {error}
                  <a
                    href="#queue"
                    className="mt-2 block text-brand-gold"
                  >
                    Check the live queue instead
                  </a>
                </div>
              )}

              <button
                type="submit"
                disabled={
                  submitting ||
                  loadingSlots ||
                  !selectedService ||
                  !date ||
                  !time
                }
                className="mt-8 flex w-full items-center justify-center gap-3 rounded-xl bg-brand-gold px-6 py-4 font-semibold text-brand-dark transition hover:bg-brand-ivory disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <CalendarDays size={20} />
                )}

                {submitting
                  ? 'Confirming Appointment...'
                  : 'Confirm Appointment'}
              </button>

              <p className="mt-4 text-center text-xs text-gray-500">
                All appointment timings are in IST.
                Availability is verified before confirmation.
              </p>

            </fieldset>

          </form>

        )}

      </div>
    </section>
  )
}

export default Booking