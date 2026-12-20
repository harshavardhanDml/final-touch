
export type SalonStatus = 'Open' | 'On Break' | 'Closed'

interface SalonStatusResponse {
  success: boolean
  status: SalonStatus
  message?: string
}

async function request(
  options?: RequestInit
): Promise<SalonStatusResponse> {
  const response = await fetch('/api/salon/status', options)
  const data: SalonStatusResponse = await response.json()

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Salon status request failed')
  }

  if (!['Open', 'On Break', 'Closed'].includes(data.status)) {
    throw new Error('Invalid salon status received')
  }

  return data
}

// Retrieve current salon status
export async function getSalonStatus(): Promise<SalonStatus> {
  const data = await request()
  return data.status
}

// Update salon status
export async function updateSalonStatus(
  status: SalonStatus
): Promise<SalonStatusResponse> {
  return request({
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status }),
  })
}
export interface SalonSchedule {
  scheduleEnabled: boolean
  manualOverride: boolean
  openingMinute: number
  closingMinute: number
  breakStartMinute: number | null
  breakEndMinute: number | null
  workingDays: number[]
}

export type ScheduleSettings = Omit<
  SalonSchedule,
  'manualOverride'
>

interface ScheduleActionResponse {
  success: boolean
  message?: string
}

interface ScheduleResponse extends ScheduleActionResponse {
  schedule: SalonSchedule
}

async function scheduleRequest<
  T extends ScheduleActionResponse
>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(url, options)
  const data: T = await response.json()

  if (!response.ok || !data.success) {
    throw new Error(
      data.message || 'Schedule request failed'
    )
  }

  return data
}

// Retrieve saved schedule
export async function getSalonSchedule(): Promise<SalonSchedule> {
  const data = await scheduleRequest<ScheduleResponse>(
    '/api/salon/schedule'
  )

  return data.schedule
}

// Save schedule settings
export function updateSalonSchedule(
  settings: ScheduleSettings
): Promise<ScheduleActionResponse> {
  return scheduleRequest<ScheduleActionResponse>(
    '/api/salon/schedule',
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(settings),
    }
  )
}

// Resume automatic scheduling
export function resumeSalonSchedule(): Promise<ScheduleActionResponse> {
  return scheduleRequest<ScheduleActionResponse>(
    '/api/salon/schedule/resume',
    {
      method: 'PATCH',
    }
  )
}
