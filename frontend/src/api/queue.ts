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
  nextToken: number | null
}
interface QueueActionResponse {
  success: boolean
  message: string
  item: QueueItem
}

interface JoinQueueResponse extends QueueActionResponse {
  cancellationKey: string
}

interface CancelQueueResponse {
  success: boolean
  message: string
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
): Promise<JoinQueueResponse> {
  return request<JoinQueueResponse>('/api/queue/join', {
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

// Cancel queue registration
export function cancelQueue(
  token: number,
  cancellationKey: string
): Promise<CancelQueueResponse> {
  return request<CancelQueueResponse>(
    `/api/queue/${token}/cancel`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ cancellationKey }),
    }
  )
}
interface FinishAndStartNextResponse {
  success: boolean
  message: string
  completed: QueueItem
  started: QueueItem
}

export function finishAndStartNext(
  currentToken: number,
  nextToken: number
): Promise<FinishAndStartNextResponse> {
  return request<FinishAndStartNextResponse>(
    `/api/queue/${currentToken}/finish-and-start-next`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ nextToken }),
    }
  )
}