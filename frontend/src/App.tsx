import { BrowserRouter, Routes, Route } from 'react-router-dom'

import Navbar from './components/Navbar'
import Hero from './components/Hero'
import Services from './components/Services'
import LiveQueue from './components/LiveQueue'
import Booking from './components/Booking'
import BarberDashboard from './pages/BarberDashboard'

function CustomerWebsite() {
  return (
    <>
      <Navbar />

      <main>
        <Hero />
        <Services />
        <LiveQueue />
        <Booking />
      </main>
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CustomerWebsite />} />
        <Route path="/barber" element={<BarberDashboard />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App