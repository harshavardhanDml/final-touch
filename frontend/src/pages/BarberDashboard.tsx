import { useEffect, useRef, useState } from 'react'
import {
  Scissors,
  Users,
  CalendarDays,
  CheckCircle,
  Wallet,
  UserPlus,
  Clock,
  ArrowLeft,
  Loader2,
  AlertCircle,
} from 'lucide-react'

import { getServices } from '../api/services'
import type { Service } from '../api/services'

import {
  getQueue,
  joinQueue,
  startService as startServiceApi,
  completeService as completeServiceApi,
finishAndStartNext as finishAndStartNextApi,
} from '../api/queue'

import type { QueueResponse } from '../api/queue'

import {
  getSalonStatus,
  updateSalonStatus,
  getSalonSchedule,
  updateSalonSchedule,
  resumeSalonSchedule,
} from '../api/salon'

import type {
  SalonStatus,
  SalonSchedule,
} from '../api/salon'

import ScheduleSettings from '../components/ScheduleSettings'

function BarberDashboard() {
  const [schedule, setSchedule] =
  useState<SalonSchedule | null>(null)
  const [salonStatus, setSalonStatus] =
    useState<SalonStatus | null>(null)

  const [queueData, setQueueData] =
    useState<QueueResponse | null>(null)

  const [services, setServices] = useState<Service[]>([])
  const [selectedService, setSelectedService] = useState(1)

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [serviceError, setServiceError] = useState('')
  const [actionError, setActionError] = useState('')
  const [message, setMessage] = useState('')

  const requestVersion = useRef(0)
  const actionLock = useRef(false)

  // Retrieve queue and salon status from backend
  async function refreshQueue() {
    const version = ++requestVersion.current

    try {
      const [data, status, scheduleData] = await Promise.all([
  getQueue(),
  getSalonStatus(),
  getSalonSchedule(),
])

      if (version !== requestVersion.current) return

      setQueueData(data)
      setSalonStatus(status)
      setSchedule(scheduleData)
      setError('')
    } catch (err) {
      if (version !== requestVersion.current) return

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load queue or salon status'
      )
    } finally {
      if (version === requestVersion.current) {
        setLoading(false)
      }
    }
  }

  // Automatically refresh data every 5 seconds
  useEffect(() => {
    let active = true
    const versionRef = requestVersion

    async function loadServices() {
      try {
        const data = await getServices()

        if (!active) return

        setServices(data)

        if (data.length > 0) {
          setSelectedService(data[0].id)
        }
      } catch (err) {
        if (!active) return

        setServiceError(
          err instanceof Error
            ? err.message
            : 'Unable to load services'
        )
      }
    }

    void loadServices()

    const initialRequest = window.setTimeout(() => {
      if (!actionLock.current) {
        void refreshQueue()
      }
    }, 0)

    const interval = window.setInterval(() => {
      if (!actionLock.current) {
        void refreshQueue()
      }
    }, 5000)

    return () => {
      active = false
      window.clearTimeout(initialRequest)
      window.clearInterval(interval)
      versionRef.current++
    }
  }, [])

  const allCustomers = queueData?.queue ?? []

  const queue = allCustomers.filter(
    (customer) => customer.status !== 'Completed'
  )

  const completedCustomers = allCustomers.filter(
    (customer) => customer.status === 'Completed'
  )

  const completed = completedCustomers.length

  const revenue = completedCustomers.reduce(
    (total, customer) => total + customer.price,
    0
  )

  const waitingCount = queueData?.waitingCount ?? 0
  const estimatedWait = queueData?.estimatedWait ?? 0

  const currentCustomer = queue.find(
    (customer) => customer.status === 'Serving'
  )

  const nextCustomer = queue.find(
    (customer) => customer.status === 'Waiting'
  )

  function formatToken(token: number) {
    return `#${String(token).padStart(2, '0')}`
  }

  // Execute backend actions safely
  async function runAction(
  action: () => Promise<{ message?: string }>
): Promise<boolean> {

  if (actionLock.current || error || !queueData) {
    return false
  }

  actionLock.current = true
  requestVersion.current++

  setBusy(true)
  setActionError('')
  setMessage('')

  try {
    const response = await action()

    setMessage(
      response.message ?? 'Updated successfully'
    )

    await refreshQueue()

    return true

  } catch (err) {

    setActionError(
      err instanceof Error
        ? err.message
        : 'Unable to complete action'
    )

    await refreshQueue()

    return false

  } finally {

    actionLock.current = false
    setBusy(false)

  }
}

  // Update salon availability through Go backend
  async function changeSalonStatus(status: SalonStatus) {
    if (
  status === salonStatus &&
  (!schedule?.scheduleEnabled || schedule.manualOverride)
) {
  return
}

    await runAction(() => updateSalonStatus(status))
  }

  // Add walk-in customer
  async function addWalkIn() {
    if (
      salonStatus !== 'Open' ||
      services.length === 0
    ) {
      return
    }

    await runAction(() => joinQueue(selectedService))
  }

  // Start customer service
  async function startService(token: number) {
    if (
      currentCustomer ||
      salonStatus !== 'Open' ||
      nextCustomer?.token !== token
    ) {
      return
    }

    await runAction(() => startServiceApi(token))
  }

  // Complete customer service
  async function completeService(token: number) {
    if (currentCustomer?.token !== token) return

    await runAction(() => completeServiceApi(token))
  }
// Complete current service and start the next customer
async function finishAndStartNext(
  currentToken: number,
  nextToken: number
) {
  if (
    salonStatus !== 'Open' ||
    currentCustomer?.token !== currentToken ||
    nextCustomer?.token !== nextToken
  ) {
    return
  }

  await runAction(() =>
    finishAndStartNextApi(currentToken, nextToken)
  )
}
  const stats = [
    {
      label: 'Waiting Customers',
      value: queueData ? waitingCount : '—',
      icon: Users,
    },
    {
      label: 'Estimated Wait',
      value: queueData ? `${estimatedWait} min` : '—',
      icon: Clock,
    },
    {
      label: 'Total Completed Services',
      value: queueData ? completed : '—',
      icon: CheckCircle,
    },
    {
      label: 'Total Service Value',
      value: queueData ? `₹${revenue}` : '—',
      icon: Wallet,
    },
  ]

  const actionsDisabled =
    busy ||
    loading ||
    Boolean(error) ||
    !queueData ||
    salonStatus === null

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

          <div className="mt-4 flex items-center gap-2 text-sm">

            <span
              className={`h-2.5 w-2.5 rounded-full ${
                error
                  ? 'bg-red-500'
                  : loading
                    ? 'bg-yellow-500'
                    : 'bg-green-500'
              }`}
            />

            <span className="text-gray-400">
              {error
                ? 'Backend disconnected'
                : loading
                  ? 'Connecting to backend...'
                  : 'Connected to live queue and salon status'}
            </span>

          </div>
        </div>

        {/* Connection error */}
        {error && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-400"
          >
            <AlertCircle size={20} />

            <span className="flex-1">{error}</span>

            <button
              type="button"
              onClick={() => void refreshQueue()}
              disabled={busy}
              className="rounded-lg border border-red-400 px-4 py-2"
            >
              Retry
            </button>
          </div>
        )}

        {/* Action error */}
        {actionError && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-400"
          >
            {actionError}
          </div>
        )}

        {/* Success message */}
        {message && (
          <div
            role="status"
            className="mb-6 flex items-center gap-3 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-green-400"
          >
            <CheckCircle size={20} />
            {message}
          </div>
        )}

        {/* Dashboard statistics */}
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

            {(
              ['Open', 'On Break', 'Closed'] as SalonStatus[]
            ).map((status) => (
              <button
                key={status}
                type="button"
                disabled={actionsDisabled}
                aria-pressed={salonStatus === status}
                onClick={() => void changeSalonStatus(status)}
                className={`rounded-lg border px-5 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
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
            ))}

          </div>

          <p className="mt-4 text-sm text-gray-400">
            Current status:{' '}
            {error
              ? 'Unavailable (connection error)'
              : salonStatus ?? 'Loading...'}
          </p>

          <p className="mt-2 text-sm text-gray-400">
            {error || salonStatus === null
              ? 'Unable to confirm availability.'
              : salonStatus === 'Open'
                ? 'Accepting new customers.'
                : 'New customers and service starts are paused. Ongoing services can still be completed.'}
          </p>

        </div>
        {schedule && (
  <ScheduleSettings
    schedule={schedule}
    disabled={actionsDisabled}
    onSave={(settings) =>
      runAction(() => updateSalonSchedule(settings))
    }
    onResume={() =>
      runAction(() => resumeSalonSchedule())
    }
  />
)}

        {/* Walk-in customers */}
        <div className="mb-8 rounded-2xl border border-white/10 bg-brand-surface p-6">

          <h3 className="mb-5 flex items-center gap-3 text-xl font-semibold">
            <UserPlus className="text-brand-gold" />
            Add Walk-in Customer
          </h3>

          {serviceError && (
            <p className="mb-4 text-sm text-red-400">
              {serviceError}
            </p>
          )}

          <div className="flex flex-col gap-4 sm:flex-row">

            <select
              aria-label="Walk-in service"
              value={selectedService}
              disabled={busy || services.length === 0}
              onChange={(event) =>
                setSelectedService(Number(event.target.value))
              }
              className="flex-1 rounded-lg border border-white/10 bg-brand-dark px-4 py-3 outline-none focus:border-brand-gold"
            >

              {services.length === 0 && (
                <option value={selectedService}>
                  No services available
                </option>
              )}

              {services.map((service) => (
                <option
                  key={service.id}
                  value={service.id}
                >
                  {service.name} — ₹{service.price}
                </option>
              ))}

            </select>

            <button
              type="button"
              onClick={addWalkIn}
              disabled={
                actionsDisabled ||
                salonStatus !== 'Open' ||
                services.length === 0
              }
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

          {loading && (
            <div className="flex items-center justify-center gap-3 py-8 text-gray-400">
              <Loader2 className="animate-spin" />
              Loading live queue...
            </div>
          )}

          {busy && (
            <div className="mb-4 flex items-center gap-2 text-sm text-brand-gold">
              <Loader2
                size={18}
                className="animate-spin"
              />
              Updating salon...
            </div>
          )}

          {!loading && !error && queue.length === 0 && (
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

                    <p
                      className={`mt-1 text-xs ${
                        customer.status === 'Serving'
                          ? 'text-green-400'
                          : 'text-brand-gold'
                      }`}
                    >
                      {customer.status}
                    </p>

                  </div>
                </div>{customer.status === 'Serving' ? (
  <div className="flex flex-col gap-3">

    {nextCustomer && salonStatus === 'Open' && (
      <>
        <p className="text-xs text-gray-400">
          Next: {formatToken(nextCustomer.token)}
          {' — '}
          {nextCustomer.service}
        </p>

        <button
          type="button"
          onClick={() =>
            finishAndStartNext(
              customer.token,
              nextCustomer.token
            )
          }
          disabled={actionsDisabled}
          className="rounded-lg bg-brand-gold px-5 py-3 text-sm font-semibold text-brand-dark transition hover:bg-brand-ivory disabled:opacity-40"
        >
          Finish & Start Next
        </button>

        <p className="text-xs text-gray-400">
          Use only when the next customer is ready.
        </p>
      </>
    )}

    <button
      type="button"
      onClick={() =>
        completeService(customer.token)
      }
      disabled={actionsDisabled}
      className="rounded-lg bg-green-500/15 px-5 py-3 text-sm font-semibold text-green-400 hover:bg-green-500/25 disabled:opacity-40"
    >
      Complete Service Only
    </button>

  </div>
) : (
                  <button
                    type="button"
                    onClick={() =>
                      startService(customer.token)
                    }
                    disabled={
                      actionsDisabled ||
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

        {/* Appointment bookings */}
        <div className="rounded-2xl border border-white/10 bg-brand-surface p-6">

          <h3 className="flex items-center gap-3 text-xl font-semibold">
            <CalendarDays className="text-brand-gold" />
            Appointment Bookings
          </h3>

          <p className="mt-4 text-sm text-gray-400">
            Customer appointments will appear here
            after booking API integration.
          </p>

        </div>

        <p className="mt-8 text-center text-xs text-gray-500">
          FINAL TOUCH · Live Queue · Updates every 5 seconds
        </p>

      </main>

    </div>
  )
}

export default BarberDashboard