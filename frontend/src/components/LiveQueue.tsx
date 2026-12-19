import { useState } from 'react'
import { Users, Clock, Scissors, UserPlus } from 'lucide-react'

type QueueCustomer = {
  token: number
  service: string
  duration: number
  status: 'Serving' | 'Waiting'
}

const initialQueue: QueueCustomer[] = [
  {
    token: 4,
    service: 'Classic Haircut',
    duration: 20,
    status: 'Serving',
  },
  {
    token: 5,
    service: 'Beard Trimming',
    duration: 15,
    status: 'Waiting',
  },
  {
    token: 6,
    service: 'Classic Haircut',
    duration: 20,
    status: 'Waiting',
  },
  {
    token: 7,
    service: 'Haircut + Beard',
    duration: 35,
    status: 'Waiting',
  },
]

function LiveQueue() {
  const [queue, setQueue] = useState(initialQueue)
  const [joinedToken, setJoinedToken] = useState<number | null>(null)

  const waitingCustomers = queue.filter(
    (customer) => customer.status === 'Waiting'
  )

  const currentCustomer = queue.find(
    (customer) => customer.status === 'Serving'
  )

  const estimatedWait = queue.reduce(
    (total, customer) => total + customer.duration,
    0
  )

  function formatToken(token: number) {
    return `#${String(token).padStart(2, '0')}`
  }

  function joinQueue() {
    if (joinedToken !== null) return

    const newToken = Math.max(
      0,
      ...queue.map((customer) => customer.token)
    ) + 1

    const newCustomer: QueueCustomer = {
      token: newToken,
      service: 'Classic Haircut',
      duration: 20,
      status: 'Waiting',
    }

    setQueue((previousQueue) => [
      ...previousQueue,
      newCustomer,
    ])

    setJoinedToken(newToken)
  }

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

        {/* Salon status */}
        <div className="mb-6 flex items-center justify-between rounded-xl border border-white/10 bg-brand-surface p-5">
          <span className="font-semibold">Salon Status</span>

          <span className="flex items-center gap-2 text-sm text-green-400">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-green-400" />
            Open Now
          </span>
        </div>

        {/* Queue statistics */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className="rounded-xl border border-white/10 bg-brand-surface p-6 text-center">
            <Users className="mx-auto mb-4 text-brand-gold" size={28} />

            <h3 className="text-3xl font-bold text-brand-gold">
              {waitingCustomers.length}
            </h3>

            <p className="mt-2 text-sm text-gray-400">
              Customers Waiting
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-brand-surface p-6 text-center">
            <Clock className="mx-auto mb-4 text-brand-gold" size={28} />

            <h3 className="text-3xl font-bold text-brand-gold">
              {estimatedWait} min
            </h3>

            <p className="mt-2 text-sm text-gray-400">
              Estimated Wait for New Arrival
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-brand-surface p-6 text-center">
            <Scissors className="mx-auto mb-4 text-brand-gold" size={28} />

            <h3 className="text-3xl font-bold text-brand-gold">
              {currentCustomer
                ? formatToken(currentCustomer.token)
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

        </div>

        {/* Join queue button */}
        <button
          type="button"
          onClick={joinQueue}
          disabled={joinedToken !== null}
          className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl bg-brand-gold px-6 py-4 font-semibold text-brand-dark transition hover:bg-brand-ivory disabled:cursor-not-allowed disabled:opacity-60"
        >
          <UserPlus size={20} />

          {joinedToken !== null
            ? `Queue Joined — ${formatToken(joinedToken)}`
            : 'Join the Queue'}
        </button>

        {joinedToken !== null && (
          <p
            role="status"
            className="mt-4 text-center text-sm text-green-400"
          >
            You have successfully joined the demo queue.
            Your token is {formatToken(joinedToken)}.
          </p>
        )}

        <p className="mt-6 text-center text-xs text-gray-500">
          Demo queue · Estimated waiting times may vary.
        </p>

      </div>
    </section>
  )
}

export default LiveQueue