
export interface Service {
  id: number
  name: string
  price: number
  duration: number
}

interface ServicesResponse {
  success: boolean
  services: Service[]
}

export async function getServices(): Promise<Service[]> {
  const response = await fetch('/api/services')

  if (!response.ok) {
    throw new Error('Failed to fetch salon services')
  }

  const data: ServicesResponse = await response.json()

  if (!data.success || !Array.isArray(data.services)) {
    throw new Error('Invalid services response')
  }

  return data.services
}
