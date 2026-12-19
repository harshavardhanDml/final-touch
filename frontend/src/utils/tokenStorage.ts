const STORAGE_KEY = 'final_touch_queue_token'

export type SavedQueueToken = {
  token: number
  serviceId: number
  joinedAt: string
  cancellationKey?: string
}

// Save customer token
export function saveQueueToken(data: SavedQueueToken) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    console.error('Unable to save queue token')
  }
}

// Retrieve customer token
export function getSavedQueueToken(): SavedQueueToken | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)

    if (!stored) return null

    const data = JSON.parse(stored)

    if (
      !data ||
      !Number.isSafeInteger(data.token) ||
      data.token <= 0 ||
      !Number.isSafeInteger(data.serviceId) ||
      data.serviceId <= 0 ||
      typeof data.joinedAt !== 'string' ||
      Number.isNaN(Date.parse(data.joinedAt))
    ) {
      clearQueueToken()
      return null
    }

    return {
      token: data.token,
      serviceId: data.serviceId,
      joinedAt: data.joinedAt,
      cancellationKey:
        typeof data.cancellationKey === 'string' &&
        /^[0-9a-f]{64}$/.test(data.cancellationKey)
          ? data.cancellationKey
          : undefined,
    }
  } catch {
    clearQueueToken()
    return null
  }
}

// Remove customer token
export function clearQueueToken() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    console.error('Unable to remove queue token')
  }
}