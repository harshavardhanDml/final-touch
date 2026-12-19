import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  CalendarDays,
  Clock,
  User,
  Phone,
  Scissors,
  CheckCircle,
} from 'lucide-react'

const services = [
  { name: 'Classic Haircut', price: 100, duration: 20 },
  { name: 'Beard Trimming', price: 60, duration: 15 },
  { name: 'Hair Styling', price: 150, duration: 25 },
  { name: 'Haircut + Beard', price: 150, duration: 35 },
  { name: 'Hair Coloring', price: 300, duration: 45 },
  { name: 'Facial & Cleanup', price: 250, duration: 30 },
]

const timeSlots = [
  '09:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '02:00 PM',
  '03:00 PM',
  '04:00 PM',
  '05:00 PM',
  '06:00 PM',
  '07:00 PM',
]

function Booking() {
  const [service, setService] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [confirmed, setConfirmed] = useState(false)

  const selectedService = services.find(
    (item) => item.name === service
  )

  const now = new Date()

  const today = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`

  const inputClass =
    'w-full rounded-lg border border-white/10 bg-brand-dark px-4 py-3 text-brand-ivory outline-none focus:border-brand-gold'

  function handleBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!service || !date || !time || !name.trim()) {
      return
    }

    if (date < today || !/^[6-9]\d{9}$/.test(phone)) {
      return
    }

    setConfirmed(true)
  }

  function resetBooking() {
    setService('')
    setDate('')
    setTime('')
    setName('')
    setPhone('')
    setConfirmed(false)
  }

  return (
    <section
      id="booking"
      className="scroll-mt-20 bg-brand-dark px-6 py-20"
    >
      <div className="mx-auto max-w-5xl">

        {/* Section heading */}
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
            Choose your service and preferred time.
          </p>
        </div>

        {confirmed ? (

          /* Booking confirmation */
          <div className="rounded-2xl border border-brand-gold/30 bg-brand-surface p-8 text-center">

            <CheckCircle
              size={64}
              className="mx-auto mb-6 text-green-400"
            />

            <h3 className="text-3xl font-bold text-brand-gold">
              Booking Preview Confirmed!
            </h3>

            <p className="mt-4 text-gray-400">
              Thank you, {name}. Here are your appointment details.
            </p>

            <div className="mx-auto mt-8 max-w-md space-y-4 rounded-xl bg-brand-dark p-6 text-left">

              <p>Service: {service}</p>
              <p>Date: {date}</p>
              <p>Time: {time}</p>
              <p>Duration: {selectedService?.duration} min</p>

              <p className="font-bold text-brand-gold">
                Total: ₹{selectedService?.price}
              </p>

            </div>

            <p className="mt-6 text-sm text-gray-400">
              This is a demo confirmation.
              No real appointment has been reserved.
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
                value={service}
                onChange={(event) => setService(event.target.value)}
                className={inputClass}
              >
                <option value="">Choose a service</option>

                {services.map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.name} — ₹{item.price}
                  </option>
                ))}

              </select>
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
                min={today}
                value={date}
                onChange={(event) => {
                  setDate(event.target.value)
                  setTime('')
                }}
                className={`${inputClass} scheme-dark`}
              />

            </div>

            {/* Time slots */}
            <div className="mb-8">

              <p className="mb-3 flex items-center gap-2 font-medium">
                <Clock size={18} className="text-brand-gold" />
                Select Preferred Time
              </p>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">

                {timeSlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    disabled={!date}
                    aria-pressed={time === slot}
                    onClick={() => setTime(slot)}
                    className={`rounded-lg border px-3 py-3 text-sm transition disabled:opacity-40 ${
                      time === slot
                        ? 'border-brand-gold bg-brand-gold font-semibold text-brand-dark'
                        : 'border-white/10 bg-brand-dark hover:border-brand-gold'
                    }`}
                  >
                    {slot}
                  </button>
                ))}

              </div>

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
                  placeholder="Enter your name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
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
                  onChange={(event) => setPhone(event.target.value)}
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

            <button
              type="submit"
              disabled={!service || !date || !time}
              className="mt-8 flex w-full items-center justify-center gap-3 rounded-xl bg-brand-gold px-6 py-4 font-semibold text-brand-dark transition hover:bg-brand-ivory disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CalendarDays size={20} />
              Confirm Appointment
            </button>

            <p className="mt-4 text-center text-xs text-gray-500">
              Demo booking · Time slots are not yet verified.
            </p>

          </form>

        )}

      </div>
    </section>
  )
}

export default Booking