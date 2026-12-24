export interface AppointmentSlot {
  startsAt: string
  endsAt: string
}

export interface Appointment {
  id: number
  serviceId: number
  service: string
  price: number
  duration: number
  startsAt: string
  endsAt: string
  status:
    | 'Booked'
    | 'CheckedIn'
    | 'Serving'
    | 'Completed'
    | 'Cancelled'
    | 'NoShow'
  queueToken: number | null
  createdAt: string
}

export interface BookingRequest {
  serviceId: number
  date: string
  startsAt: string
  name: string
  phone: string
}

interface ApiResponse {
  success: boolean
  message?: string
}

interface SlotsResponse extends ApiResponse {
  slots: AppointmentSlot[]
}

export interface BookingResponse extends ApiResponse {
  appointment: Appointment
  bookingKey: string
}

export class AppointmentApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'AppointmentApiError'
    this.status = status
  }
}

async function request<T extends ApiResponse>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(url, options)
  const data: T = await response.json()

  if (!response.ok || !data.success) {
    throw new AppointmentApiError(
      data.message || 'Appointment request failed',
      response.status
    )
  }

  return data
}

// Retrieve available slots
export async function getAppointmentSlots(
  serviceId: number,
  date: string,
  signal?: AbortSignal
): Promise<AppointmentSlot[]> {
  const params = new URLSearchParams({
    serviceId: String(serviceId),
    date,
  })

  const data = await request<SlotsResponse>(
    `/api/appointments/slots?${params.toString()}`,
    { signal }
  )

  return data.slots
}

// Create an appointment
export function createAppointment(
  booking: BookingRequest
): Promise<BookingResponse> {
  return request<BookingResponse>(
    '/api/appointments',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(booking),
    }
  )
}
interface AppointmentResponse extends ApiResponse {
  appointment: Appointment
}

// Retrieve current booking status
export async function getAppointmentStatus(
  id: number,
  bookingKey: string,
  signal?: AbortSignal
): Promise<Appointment> {
  const data = await request<AppointmentResponse>(
    `/api/appointments/${id}/status`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ bookingKey }),
      signal,
    }
  )

  return data.appointment
}

// Cancel an existing booking
export async function cancelAppointment(
  id: number,
  bookingKey: string
): Promise<Appointment> {
  const data = await request<AppointmentResponse>(
    `/api/appointments/${id}/cancel`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ bookingKey }),
    }
  )

  return data.appointment
}

interface BarberAppointmentsResponse extends ApiResponse {
  appointments: Appointment[]
  count: number
}

// Retrieve appointments for the selected date
export async function getBarberAppointments(
  date: string,
  signal?: AbortSignal
): Promise<Appointment[]> {

  const params = new URLSearchParams({
    date,
  })

  const data = await request<BarberAppointmentsResponse>(
    `/api/barber/appointments?${params.toString()}`,
    {
      method: 'GET',
      cache: 'no-store',
      signal,
    }
  )

  return data.appointments
}

// Customer appointment check-in
export async function checkInAppointment(
  id: number,
  bookingKey: string
): Promise<Appointment> {
  const data = await request<AppointmentResponse>(
    `/api/appointments/${id}/check-in`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ bookingKey }),
    }
  )

  return data.appointment
}