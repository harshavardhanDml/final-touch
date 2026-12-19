
export interface QueueItem {
  token: number
  serviceId: number
  service: string
  duration: number
  price: number
  status: 'Waiting' | 'Serving' | 'Completed'
  joinedAt: string
}

export interface QueueResponse {
  success: boolean
  queue: QueueItem[]
  waitingCount: number
  estimatedWait: number
  nowServing: number
}

interface QueueActionResponse {
  success: boolean
  message: string
  item: QueueItem
}

async function request<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(url, options)
  const data = await response.json()

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Queue request failed')
  }

  return data as T
}

// Retrieve queue
export function getQueue(): Promise<QueueResponse> {
  return request<QueueResponse>('/api/queue')
}

// Join queue
export function joinQueue(
  serviceId: number
): Promise<QueueActionResponse> {
  return request<QueueActionResponse>('/api/queue/join', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ serviceId }),
  })
}

// Start service
export function startService(
  token: number
): Promise<QueueActionResponse> {
  return request<QueueActionResponse>(
    `/api/queue/${token}/start`,
    { method: 'PATCH' }
  )
}

// Complete service
export function completeService(
  token: number
): Promise<QueueActionResponse> {
  return request<QueueActionResponse>(
    `/api/queue/${token}/complete`,
    { method: 'PATCH' }
  )
}
