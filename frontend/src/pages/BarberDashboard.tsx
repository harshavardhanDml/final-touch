import { useState } from 'react'
import {
  Scissors,
  Users,
  CalendarDays,
  CheckCircle,
  Wallet,
  UserPlus,
  Clock,
  ArrowLeft,
} from 'lucide-react'

type SalonStatus = 'Open' | 'On Break' | 'Closed'

type Customer = {
  token: number
  service: string
  duration: number
  price: number
  status: 'Serving' | 'Waiting'
}

const services = [
  { name: 'Classic Haircut', price: 100, duration: 20 },
  { name: 'Beard Trimming', price: 60, duration: 15 },
  { name: 'Hair Styling', price: 150, duration: 25 },
  { name: 'Haircut + Beard', price: 150, duration: 35 },
  { name: 'Hair Coloring', price: 300, duration: 45 },
  { name: 'Facial & Cleanup', price: 250, duration: 30 },
]

const initialQueue: Customer[] = [
  {
    token: 4,
    service: 'Classic Haircut',
    duration: 20,
    price: 100,
    status: 'Serving',
  },
  {
    token: 5,
    service: 'Beard Trimming',
    duration: 15,
    price: 60,
    status: 'Waiting',
  },
  {
    token: 6,
    service: 'Classic Haircut',
    duration: 20,
    price: 100,
    status: 'Waiting',
  },
  {
    token: 7,
    service: 'Haircut + Beard',
    duration: 35,
    price: 150,
    status: 'Waiting',
  },
]

function BarberDashboard() {
  const [salonStatus, setSalonStatus] =
    useState<SalonStatus>('Open')

  const [queue, setQueue] = useState(initialQueue)
  const [completed, setCompleted] = useState(0)
  const [revenue, setRevenue] = useState(0)
  const [nextToken, setNextToken] = useState(8)
  const [selectedService, setSelectedService] =
    useState('Classic Haircut')

  const waitingCount = queue.filter(
    (customer) => customer.status === 'Waiting'
  ).length

  const currentCustomer = queue.find(
    (customer) => customer.status === 'Serving'
  )

  const nextCustomer = queue.find(
    (customer) => customer.status === 'Waiting'
  )

  const estimatedWait = queue.reduce(
    (total, customer) => total + customer.duration,
    0
  )

  function formatToken(token: number) {
    return `#${String(token).padStart(2, '0')}`
  }

  function addWalkIn() {
    if (salonStatus !== 'Open') return

    const service = services.find(
      (item) => item.name === selectedService
    )

    if (!service) return

    const customer: Customer = {
      token: nextToken,
      service: service.name,
      duration: service.duration,
      price: service.price,
      status: 'Waiting',
    }

    setQueue((previous) => [...previous, customer])
    setNextToken((previous) => previous + 1)
  }

  function startService(token: number) {
    if (
      currentCustomer ||
      salonStatus !== 'Open' ||
      nextCustomer?.token !== token
    ) {
      return
    }

    setQueue((previous) =>
      previous.map((customer) =>
        customer.token === token
          ? { ...customer, status: 'Serving' }
          : customer
      )
    )
  }

  function completeService(token: number) {
    const customer = queue.find(
      (item) =>
        item.token === token &&
        item.status === 'Serving'
    )

    if (!customer) return

    setCompleted((previous) => previous + 1)
    setRevenue((previous) => previous + customer.price)

    setQueue((previous) =>
      previous.filter((item) => item.token !== token)
    )
  }

  const stats = [
    {
      label: 'Waiting Customers',
      value: waitingCount,
      icon: Users,
    },
    {
      label: 'Estimated Wait',
      value: `${estimatedWait} min`,
      icon: Clock,
    },
    {
      label: 'Completed Services',
      value: completed,
      icon: CheckCircle,
    },
    {
      label: 'Session Revenue',
      value: `₹${revenue}`,
      icon: Wallet,
    },
  ]

  return (
    <div className="min-h-screen bg-brand-dark">

      {/* Dashboard header */}
      <header className="border-b border-white/10 bg-brand-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">

          <div className="flex items-center gap-3">
            <Scissors
              size={30}
              className="text-brand-gold"
            />

            <div>
              <h1 className="text-xl font-bold">
                FINAL{' '}
                <span className="text-brand-gold">
                  TOUCH
                </span>
              </h1>

              <p className="text-xs text-gray-400">
                Barber Dashboard
              </p>
            </div>
          </div>

          <a
            href="/"
            className="flex items-center gap-2 text-sm text-brand-gold"
          >
            <ArrowLeft size={18} />
            Customer Website
          </a>

        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-10">

        {/* Welcome heading */}
        <div className="mb-10">
          <p className="mb-2 text-xs uppercase tracking-widest text-brand-gold">
            Salon Management
          </p>

          <h2 className="text-3xl font-bold md:text-4xl">
            Welcome, Barber
          </h2>

          <p className="mt-3 text-gray-400">
            Manage your salon from one place.
          </p>
        </div>

        {/* Statistics */}
        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">

          {stats.map((stat) => {
            const Icon = stat.icon

            return (
              <div
                key={stat.label}
                className="rounded-xl border border-white/10 bg-brand-surface p-5"
              >
                <Icon
                  size={26}
                  className="mb-4 text-brand-gold"
                />

                <h3 className="text-2xl font-bold text-brand-gold md:text-3xl">
                  {stat.value}
                </h3>

                <p className="mt-2 text-sm text-gray-400">
                  {stat.label}
                </p>
              </div>
            )
          })}

        </div>

        {/* Salon availability */}
        <div className="mb-8 rounded-2xl border border-white/10 bg-brand-surface p-6">

          <h3 className="mb-5 text-xl font-semibold">
            Salon Availability
          </h3>

          <div className="flex flex-wrap gap-3">

            {(['Open', 'On Break', 'Closed'] as SalonStatus[]).map(
              (status) => (
                <button
                  key={status}
                  type="button"
                  aria-pressed={salonStatus === status}
                  onClick={() => setSalonStatus(status)}
                  className={`rounded-lg border px-5 py-3 text-sm font-semibold transition ${
                    salonStatus === status
                      ? status === 'Open'
                        ? 'border-green-500 bg-green-500/15 text-green-400'
                        : status === 'On Break'
                          ? 'border-yellow-500 bg-yellow-500/15 text-yellow-400'
                          : 'border-red-500 bg-red-500/15 text-red-400'
                      : 'border-white/10 text-gray-400 hover:border-brand-gold'
                  }`}
                >
                  {status}
                </button>
              )
            )}

          </div>

          <p className="mt-4 text-sm text-gray-400">
            Current status: {salonStatus}
          </p>

        </div>

        {/* Walk-in customer */}
        <div className="mb-8 rounded-2xl border border-white/10 bg-brand-surface p-6">

          <h3 className="mb-5 flex items-center gap-3 text-xl font-semibold">
            <UserPlus className="text-brand-gold" />
            Add Walk-in Customer
          </h3>

          <div className="flex flex-col gap-4 sm:flex-row">

            <select
              aria-label="Walk-in service"
              value={selectedService}
              onChange={(event) =>
                setSelectedService(event.target.value)
              }
              className="flex-1 rounded-lg border border-white/10 bg-brand-dark px-4 py-3 outline-none focus:border-brand-gold"
            >
              {services.map((service) => (
                <option
                  key={service.name}
                  value={service.name}
                >
                  {service.name} — ₹{service.price}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={addWalkIn}
              disabled={salonStatus !== 'Open'}
              className="rounded-lg bg-brand-gold px-6 py-3 font-semibold text-brand-dark disabled:cursor-not-allowed disabled:opacity-40"
            >
              Add Customer
            </button>

          </div>

        </div>

        {/* Manage queue */}
        <div className="mb-8 rounded-2xl border border-white/10 bg-brand-surface p-6">

          <h3 className="mb-6 text-xl font-semibold">
            Manage Queue
          </h3>

          {queue.length === 0 && (
            <p className="py-8 text-center text-gray-400">
              No customers in the queue.
            </p>
          )}

          <div className="divide-y divide-white/10">

            {queue.map((customer) => (
              <div
                key={customer.token}
                className="flex flex-wrap items-center justify-between gap-4 py-5"
              >

                <div className="flex items-center gap-4">

                  <span className="rounded-lg bg-brand-gold/10 px-4 py-3 font-bold text-brand-gold">
                    {formatToken(customer.token)}
                  </span>

                  <div>
                    <h4 className="font-semibold">
                      {customer.service}
                    </h4>

                    <p className="mt-1 text-xs text-gray-400">
                      {customer.duration} min · ₹{customer.price}
                    </p>

                    <p className="mt-1 text-xs text-brand-gold">
                      {customer.status}
                    </p>
                  </div>

                </div>

                {customer.status === 'Serving' ? (
                  <button
                    type="button"
                    onClick={() =>
                      completeService(customer.token)
                    }
                    className="rounded-lg bg-green-500/15 px-5 py-3 text-sm font-semibold text-green-400 hover:bg-green-500/25"
                  >
                    Complete
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      startService(customer.token)
                    }
                    disabled={
                      Boolean(currentCustomer) ||
                      salonStatus !== 'Open' ||
                      nextCustomer?.token !== customer.token
                    }
                    className="rounded-lg bg-brand-gold px-5 py-3 text-sm font-semibold text-brand-dark disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    Start Service
                  </button>
                )}

              </div>
            ))}

          </div>

        </div>

        {/* Appointment section */}
        <div className="rounded-2xl border border-white/10 bg-brand-surface p-6">

          <h3 className="flex items-center gap-3 text-xl font-semibold">
            <CalendarDays className="text-brand-gold" />
            Appointment Bookings
          </h3>

          <p className="mt-4 text-sm text-gray-400">
            Customer appointments will appear here
            after backend integration.
          </p>

        </div>

        <p className="mt-8 text-center text-xs text-gray-500">
          FINAL TOUCH · Development Dashboard · Demo Data
        </p>

      </main>
    </div>
  )
}

export default BarberDashboard