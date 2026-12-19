import { useEffect, useRef, useState } from 'react'
import {
  Users,
  Clock,
  Scissors,
  UserPlus,
  Loader2,
  AlertCircle,
  Store,
  Coffee,
  Lock,
} from 'lucide-react'

import {
  getQueue,
  joinQueue as joinQueueApi,
} from '../api/queue'

import type { QueueResponse } from '../api/queue'

import { getSalonStatus } from '../api/salon'
import type { SalonStatus } from '../api/salon'

function LiveQueue() {
  const [queueData, setQueueData] =
    useState<QueueResponse | null>(null)

  const [salonStatus, setSalonStatus] =
    useState<SalonStatus | null>(null)

  const [joinedToken, setJoinedToken] =
    useState<number | null>(null)

  const [loading, setLoading] = useState(true)
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState('')
  const [joinError, setJoinError] = useState('')

  const requestVersion = useRef(0)
  const joinLock = useRef(false)

  // Retrieve queue and salon status from backend
  async function refreshQueue() {
    const version = ++requestVersion.current

    try {
      const [data, status] = await Promise.all([
        getQueue(),
        getSalonStatus(),
      ])

      if (version !== requestVersion.current) return

      setQueueData(data)
      setSalonStatus(status)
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

  // Automatically refresh every 5 seconds
  useEffect(() => {
    const versionRef = requestVersion

    const initialRequest = window.setTimeout(() => {
      if (!joinLock.current) {
        void refreshQueue()
      }
    }, 0)

    const interval = window.setInterval(() => {
      if (!joinLock.current) {
        void refreshQueue()
      }
    }, 5000)

    return () => {
      window.clearTimeout(initialRequest)
      window.clearInterval(interval)
      versionRef.current++
    }
  }, [])

  const queue = (queueData?.queue ?? []).filter(
    (customer) => customer.status !== 'Completed'
  )

  const waitingCount = queueData?.waitingCount ?? 0
  const estimatedWait = queueData?.estimatedWait ?? 0
  const nowServing = queueData?.nowServing ?? 0

  const joinedCustomer = queueData?.queue.find(
    (customer) => customer.token === joinedToken
  )

  const serviceCompleted =
    joinedCustomer?.status === 'Completed'

  const alreadyJoined =
    joinedToken !== null && !serviceCompleted

  const isSalonOpen =
    salonStatus === 'Open' && !error && !loading

  function formatToken(token: number) {
    return `#${String(token).padStart(2, '0')}`
  }

  // Join queue through backend
  async function handleJoinQueue() {
    if (
      joinLock.current ||
      joining ||
      alreadyJoined ||
      !isSalonOpen
    ) {
      return
    }

    joinLock.current = true
    requestVersion.current++

    setJoining(true)
    setJoinError('')

    try {
      // Service ID 1 = Classic Haircut
      const response = await joinQueueApi(1)

      setJoinedToken(response.item.token)

      await refreshQueue()
    } catch (err) {
      setJoinError(
        err instanceof Error
          ? err.message
          : 'Unable to join the queue'
      )

      await refreshQueue()
    } finally {
      joinLock.current = false
      setJoining(false)
    }
  }

  // Determine availability appearance
  const statusColor =
    error || salonStatus === null
      ? 'text-gray-400'
      : salonStatus === 'Open'
        ? 'text-green-400'
        : salonStatus === 'On Break'
          ? 'text-yellow-400'
          : 'text-red-400'

  return (
    <section
      id="queue"
      className="scroll-mt-20 bg-brand-dark px-6 py-20"
    >
      <div className="mx-auto max-w-5xl">

        {/* Section heading */}
        <div className="mb-12 text-center">

          <p className="mb-4 text-xs uppercase tracking-[0.35em] text-brand-gold">
            Your time matters
          </p>

          <h2 className="text-4xl font-bold md:text-5xl">
            Live <span className="text-brand-gold">Queue</span>
          </h2>

          <p className="mt-4 text-gray-400">
            Know your waiting time before you arrive.
          </p>

        </div>

        {/* Salon availability */}
        <div className="mb-6 rounded-xl border border-white/10 bg-brand-surface p-5">

          <div className="flex items-center justify-between gap-4">

            <div className="flex items-center gap-3">

              <Store
                size={24}
                className="text-brand-gold"
              />

              <span className="font-semibold">
                Salon Status
              </span>

            </div>

            <span
              className={`flex items-center gap-2 font-medium ${statusColor}`}
            >

              {loading || error || salonStatus === null ? (
                <span className="h-2.5 w-2.5 rounded-full bg-gray-500" />
              ) : salonStatus === 'Open' ? (
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-green-400" />
              ) : salonStatus === 'On Break' ? (
                <Coffee size={18} />
              ) : (
                <Lock size={18} />
              )}

              {loading
                ? 'Checking...'
                : error || salonStatus === null
                  ? 'Unavailable'
                  : salonStatus === 'Open'
                    ? 'Open Now'
                    : salonStatus}

            </span>

          </div>

          <p className="mt-3 text-sm text-gray-400">

            {loading
              ? 'Checking salon availability...'
              : error || salonStatus === null
                ? 'Unable to confirm current salon availability.'
                : salonStatus === 'Open'
                  ? 'The salon is accepting customers.'
                  : salonStatus === 'On Break'
                    ? 'The barber is currently taking a break. Please check back shortly.'
                    : 'The salon is currently closed.'}

          </p>

        </div>

        {/* API connection status */}
        <div className="mb-6 flex items-center justify-between rounded-xl border border-white/10 bg-brand-surface p-5">

          <span className="font-semibold">
            Queue Connection
          </span>

          <span
            className={`flex items-center gap-2 text-sm ${
              loading
                ? 'text-brand-gold'
                : error
                  ? 'text-red-400'
                  : 'text-green-400'
            }`}
          >

            <span
              className={`h-2.5 w-2.5 rounded-full ${
                loading
                  ? 'animate-pulse bg-brand-gold'
                  : error
                    ? 'bg-red-400'
                    : 'animate-pulse bg-green-400'
              }`}
            />

            {loading
              ? 'Connecting'
              : error
                ? 'Disconnected'
                : 'Live'}

          </span>

        </div>

        {/* Loading state */}
        {loading && (
          <div
            role="status"
            className="flex items-center justify-center gap-3 py-12 text-brand-gold"
          >

            <Loader2
              className="animate-spin"
              size={24}
            />

            Loading live queue...

          </div>
        )}

        {/* Connection error */}
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 p-5"
          >

            <div className="flex items-center gap-3 text-red-400">
              <AlertCircle size={20} />
              {error}
            </div>

            <p className="mt-2 text-sm text-gray-400">
              {queueData
                ? 'Showing the last available queue information.'
                : 'Please check whether the backend is running.'}
            </p>

            <button
              type="button"
              disabled={joining}
              onClick={() => void refreshQueue()}
              className="mt-4 rounded-lg bg-brand-gold px-4 py-2 text-sm font-semibold text-brand-dark disabled:opacity-50"
            >
              Try Again
            </button>

          </div>
        )}

        {queueData && (
          <>

            {/* Queue statistics */}
            <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">

              <div className="rounded-xl border border-white/10 bg-brand-surface p-6 text-center">

                <Users
                  className="mx-auto mb-4 text-brand-gold"
                  size={28}
                />

                <h3 className="text-3xl font-bold text-brand-gold">
                  {waitingCount}
                </h3>

                <p className="mt-2 text-sm text-gray-400">
                  Customers Waiting
                </p>

              </div>

              <div className="rounded-xl border border-white/10 bg-brand-surface p-6 text-center">

                <Clock
                  className="mx-auto mb-4 text-brand-gold"
                  size={28}
                />

                <h3 className="text-3xl font-bold text-brand-gold">
                  {isSalonOpen
                    ? `${estimatedWait} min`
                    : '—'}
                </h3>

                <p className="mt-2 text-sm text-gray-400">
                  Estimated Wait for New Arrival
                </p>

              </div>

              <div className="rounded-xl border border-white/10 bg-brand-surface p-6 text-center">

                <Scissors
                  className="mx-auto mb-4 text-brand-gold"
                  size={28}
                />

                <h3 className="text-3xl font-bold text-brand-gold">
                  {nowServing > 0
                    ? formatToken(nowServing)
                    : '—'}
                </h3>

                <p className="mt-2 text-sm text-gray-400">
                  Now Serving
                </p>

              </div>

            </div>

            {/* Current queue */}
            <div className="rounded-2xl border border-white/10 bg-brand-surface p-6">

              <h3 className="mb-6 text-xl font-semibold">
                Current Queue
              </h3>

              {queue.length === 0 ? (
                <div className="py-8 text-center">

                  <Scissors
                    className="mx-auto mb-4 text-brand-gold"
                    size={32}
                  />

                  <p className="font-medium">
                    No customers in the queue
                  </p>

                  <p className="mt-2 text-sm text-gray-400">
                    {isSalonOpen
                      ? 'Be the first to join!'
                      : 'The salon is not accepting new customers right now.'}
                  </p>

                </div>
              ) : (
                <div className="divide-y divide-white/10">

                  {queue.map((customer) => (
                    <div
                      key={customer.token}
                      className="flex items-center justify-between gap-3 py-5"
                    >

                      <div className="flex items-center gap-4">

                        <div className="rounded-lg bg-brand-gold/10 px-4 py-3 font-bold text-brand-gold">
                          {formatToken(customer.token)}
                        </div>

                        <div>

                          <h4 className="font-medium">
                            {customer.service}
                          </h4>

                          <p className="mt-1 text-xs text-gray-400">
                            {customer.duration} min
                            {customer.token === joinedToken
                              ? ' · Your token'
                              : ''}
                          </p>

                        </div>

                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs ${
                          customer.status === 'Serving'
                            ? 'bg-green-500/10 text-green-400'
                            : 'bg-brand-gold/10 text-brand-gold'
                        }`}
                      >
                        {customer.status}
                      </span>

                    </div>
                  ))}

                </div>
              )}

            </div>

            {/* Join Queue button */}
            <button
              type="button"
              onClick={handleJoinQueue}
              disabled={
                joining ||
                !isSalonOpen ||
                alreadyJoined
              }
              className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl bg-brand-gold px-6 py-4 font-semibold text-brand-dark transition hover:bg-brand-ivory disabled:cursor-not-allowed disabled:opacity-60"
            >

              {joining ? (
                <Loader2
                  className="animate-spin"
                  size={20}
                />
              ) : alreadyJoined ? (
                <Users size={20} />
              ) : error || salonStatus === null || salonStatus === 'Closed' ? (
                <Lock size={20} />
              ) : salonStatus === 'On Break' ? (
                <Coffee size={20} />
              ) : (
                <UserPlus size={20} />
              )}

              {joining
                ? 'Joining Queue...'
                : alreadyJoined
                  ? `Queue Joined — ${formatToken(joinedToken!)}`
                  : loading
                    ? 'Checking availability...'
                    : error || salonStatus === null
                      ? 'Salon availability unknown'
                      : salonStatus === 'Closed'
                        ? 'Salon is Closed'
                        : salonStatus === 'On Break'
                          ? 'Salon is On Break'
                          : 'Join the Queue'}

            </button>

            {/* Join error */}
            {joinError && (
              <p
                role="alert"
                className="mt-4 text-center text-sm text-red-400"
              >
                {joinError}
              </p>
            )}

            {/* Customer token notification */}
            {joinedToken !== null && (
              <p
                role="status"
                className="mt-4 text-center text-sm text-green-400"
              >
                {serviceCompleted
                  ? 'Your service has been completed. Thank you!'
                  : joinedCustomer?.status === 'Serving'
                    ? `It's your turn! Token ${formatToken(joinedToken)} is now being served.`
                    : `You have joined the queue. Your token is ${formatToken(joinedToken)}.`}
              </p>
            )}

          </>
        )}

        <p className="mt-6 text-center text-xs text-gray-500">
          Queue and salon status refresh every 5 seconds.
          Estimated waiting times may vary.
        </p>

      </div>
    </section>
  )
}

export default LiveQueue