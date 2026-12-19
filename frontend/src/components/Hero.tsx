import { CalendarDays, ArrowRight, Clock } from 'lucide-react'

function Hero() {
  return (
    <section
      id="home"
      className="relative flex min-h-[calc(100vh-80px)] items-center overflow-hidden bg-brand-dark"
    >
      {/* Background image */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('/images/salon-hero.png')",
        }}
      />

      {/* Dark gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/60 to-black/20" />

      {/* Hero content */}
     <div className="relative z-10 mx-auto w-full max-w-7xl px-6 py-12 lg:px-12">
        <p className="mb-6 text-xs font-semibold uppercase tracking-[0.35em] text-brand-gold">
          The modern grooming experience
        </p>

        <h1 className="text-4xl font-bold leading-tight text-brand-ivory sm:text-5xl lg:text-7xl">
          Your Style.
          <br />
          Your Time.
          <br />
          <span className="text-brand-gold">
            Final Touch.
          </span>
        </h1>

        <p className="mt-6 max-w-lg text-base leading-relaxed text-gray-300 md:text-lg">
          Skip the unnecessary waiting. Book your next
          haircut, check the live queue and experience
          a smarter way to visit your salon.
        </p>

        <div className="mt-10 flex flex-col gap-4 sm:flex-row">

          <a
            href="#booking"
            className="flex items-center justify-center gap-3 rounded-lg bg-brand-gold px-7 py-4 font-semibold text-brand-dark transition hover:bg-brand-ivory"
          >
            <CalendarDays size={20} />
            Book Appointment
            <ArrowRight size={18} />
          </a>

          <a
            href="#queue"
            className="flex items-center justify-center gap-3 rounded-lg border border-brand-gold/60 px-7 py-4 font-semibold text-brand-gold transition hover:bg-brand-gold hover:text-brand-dark"
          >
            <Clock size={20} />
            View Live Queue
          </a>

        </div>

        <p className="mt-8 text-xs uppercase tracking-[0.25em] text-gray-400">
          Great style. Less waiting.
        </p>

      </div>
    </section>
  )
}

export default Hero