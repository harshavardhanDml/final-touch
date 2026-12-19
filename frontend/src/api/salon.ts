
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
