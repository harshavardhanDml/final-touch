import type { Appointment } from '../api/appointments'

const STORAGE_KEY = 'final_touch_appointments'

export type SavedAppointment = {
  appointment: Appointment
  bookingKey: string
}

// Retrieve locally saved bookings
export function getSavedAppointments(): SavedAppointment[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)

    if (!stored) return []

    const data: unknown = JSON.parse(stored)

    if (!Array.isArray(data)) return []

    return data.filter((item) =>
      item &&
      item.appointment &&
      Number.isSafeInteger(item.appointment.id) &&
      item.appointment.id > 0 &&
      typeof item.bookingKey === 'string' &&
      /^[a-f0-9]{64}$/.test(item.bookingKey)
    )
  } catch {
    return []
  }
}

// Save a confirmed booking
export function saveAppointment(
  booking: SavedAppointment
): boolean {
  try {
    const existing = getSavedAppointments()

    const updated = existing.filter(
      (item) =>
        item.appointment.id !== booking.appointment.id
    )

    updated.push(booking)

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updated)
    )

    return true
  } catch {
    return false
  }
}

// Remove a locally saved booking
export function removeSavedAppointment(id: number) {
  const updated = getSavedAppointments().filter(
    (item) => item.appointment.id !== id
  )

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updated)
    )
  } catch {
    console.error('Unable to remove saved appointment')
  }
}