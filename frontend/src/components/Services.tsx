
import { useEffect, useState } from 'react'
import {
  Scissors,
  Clock,
  Sparkles,
  Brush,
  Palette,
  User,
} from 'lucide-react'

import { getServices } from '../api/services'
import type { Service } from '../api/services'

// Visual information for each service
const serviceDetails = {
  1: {
    description: 'A clean and stylish haircut tailored to you.',
    icon: Scissors,
  },
  2: {
    description: 'Precision trimming for a sharp and refined look.',
    icon: User,
  },
  3: {
    description: 'Professional styling for every occasion.',
    icon: Brush,
  },
  4: {
    description: 'A complete grooming experience.',
    icon: Scissors,
  },
  5: {
    description: 'Refresh your look with a new hair color.',
    icon: Palette,
  },
  6: {
    description: 'Relax and refresh your skin.',
    icon: Sparkles,
  },
}

function Services() {
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadServices() {
      try {
        const data = await getServices()

        if (active) {
          setServices(data)
        }
      } catch {
        if (active) {
          setError('Unable to load services. Please try again later.')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadServices()

    return () => {
      active = false
    }
  }, [])

  return (
    <section
      id="services"
      className="scroll-mt-20 bg-brand-dark px-6 py-20"
    >
      <div className="mx-auto max-w-7xl">

        {/* Section heading */}
        <div className="mb-12 text-center">
          <p className="mb-4 text-xs uppercase tracking-[0.35em] text-brand-gold">
            Crafted for you
          </p>

          <h2 className="text-4xl font-bold md:text-5xl">
            Our <span className="text-brand-gold">Services</span>
          </h2>

          <p className="mt-4 text-gray-400">
            Premium grooming. Transparent pricing. No surprises.
          </p>
        </div>

        {/* Loading state */}
        {loading && (
          <div className="py-12 text-center" role="status">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-brand-gold/20 border-t-brand-gold" />

            <p className="text-gray-400">
              Loading salon services...
            </p>
          </div>
        )}

        {/* Error state */}
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-500/30 bg-red-500/10 p-8 text-center"
          >
            <p className="text-red-400">{error}</p>

            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-brand-gold px-6 py-3 font-semibold text-brand-dark"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && services.length === 0 && (
          <p className="py-12 text-center text-gray-400">
            No salon services are currently available.
          </p>
        )}

        {/* Service cards */}
        {!loading && !error && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">

            {services.map((service) => {
              const details =
                serviceDetails[
                  service.id as keyof typeof serviceDetails
                ]

              const Icon = details?.icon ?? Scissors

              return (
                <div
                  key={service.id}
                  className="group rounded-2xl border border-white/10 bg-brand-surface p-7 transition duration-300 hover:-translate-y-1 hover:border-brand-gold/60"
                >
                  <div className="mb-6 inline-flex rounded-xl bg-brand-gold/10 p-4 text-brand-gold">
                    <Icon size={28} />
                  </div>

                  <h3 className="text-xl font-semibold">
                    {service.name}
                  </h3>

                  <p className="mt-3 min-h-12 text-sm leading-relaxed text-gray-400">
                    {details?.description ??
                      'Professional grooming service.'}
                  </p>

                  <div className="my-6 border-t border-white/10" />

                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold text-brand-gold">
                      ₹{service.price}
                    </span>

                    <span className="flex items-center gap-2 text-sm text-gray-400">
                      <Clock size={16} />
                      {service.duration} min
                    </span>
                  </div>
                </div>
              )
            })}

          </div>
        )}

      </div>
    </section>
  )
}

export default Services
