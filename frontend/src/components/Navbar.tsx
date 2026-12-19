
import { useState } from 'react'
import { Scissors, Menu, X, CalendarDays } from 'lucide-react'

const navLinks = [
  { name: 'Home', href: '#home' },
  { name: 'Services', href: '#services' },
  { name: 'Live Queue', href: '#queue' },
  { name: 'About', href: '#about' },
]

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-brand-dark/95 backdrop-blur-lg">

      <nav className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">

        {/* Brand logo */}
        <a href="#home" className="flex items-center gap-3">
          <Scissors size={30} className="text-brand-gold" />

          <span className="text-xl font-bold tracking-wider">
            FINAL <span className="text-brand-gold">TOUCH</span>
          </span>
        </a>

        {/* Desktop navigation */}
        <div className="hidden items-center gap-8 lg:flex">
          {navLinks.map((link) => (
            <a
              key={link.name}
              href={link.href}
              className="text-sm text-gray-300 transition hover:text-brand-gold"
            >
              {link.name}
            </a>
          ))}
        </div>

        {/* Desktop booking button */}
        <a
          href="#booking"
          className="hidden items-center gap-2 rounded-lg bg-brand-gold px-5 py-3 text-sm font-semibold text-brand-dark transition hover:bg-brand-ivory lg:flex"
        >
          <CalendarDays size={18} />
          Book Now
        </a>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          className="text-brand-gold lg:hidden"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
        >
          {menuOpen ? <X size={28} /> : <Menu size={28} />}
        </button>

      </nav>

      {/* Mobile navigation */}
      {menuOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-white/10 px-6 py-5 lg:hidden"
        >
          <div className="flex flex-col gap-5">

            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="text-gray-300 hover:text-brand-gold"
              >
                {link.name}
              </a>
            ))}

            <a
              href="#booking"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg bg-brand-gold px-5 py-3 text-center font-semibold text-brand-dark"
            >
              Book Now
            </a>

          </div>
        </div>
      )}

    </header>
  )
}

export default Navbar
