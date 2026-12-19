import { Scissors, Clock, Sparkles, Brush, Palette, User } from 'lucide-react'

const services = [
  {
    name: 'Classic Haircut',
    description: 'A clean and stylish haircut tailored to you.',
    price: 100,
    duration: 20,
    icon: Scissors,
  },
  {
    name: 'Beard Trimming',
    description: 'Precision trimming for a sharp and refined look.',
    price: 60,
    duration: 15,
    icon: User,
  },
  {
    name: 'Hair Styling',
    description: 'Professional styling for every occasion.',
    price: 150,
    duration: 25,
    icon: Brush,
  },
  {
    name: 'Haircut + Beard',
    description: 'A complete grooming experience.',
    price: 150,
    duration: 35,
    icon: Scissors,
  },
  {
    name: 'Hair Coloring',
    description: 'Refresh your look with a new hair color.',
    price: 300,
    duration: 45,
    icon: Palette,
  },
  {
    name: 'Facial & Cleanup',
    description: 'Relax and refresh your skin.',
    price: 250,
    duration: 30,
    icon: Sparkles,
  },
]

function Services() {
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

        {/* Service cards */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">

          {services.map((service) => {
            const Icon = service.icon

            return (
              <div
                key={service.name}
                className="group rounded-2xl border border-white/10 bg-brand-surface p-7 transition duration-300 hover:-translate-y-1 hover:border-brand-gold/60"
              >
                <div className="mb-6 inline-flex rounded-xl bg-brand-gold/10 p-4 text-brand-gold">
                  <Icon size={28} />
                </div>

                <h3 className="text-xl font-semibold">
                  {service.name}
                </h3>

                <p className="mt-3 min-h-12 text-sm leading-relaxed text-gray-400">
                  {service.description}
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
      </div>
    </section>
  )
}

export default Services