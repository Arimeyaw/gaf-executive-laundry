import api from '../api/axios'

export interface GarmentPassport {
  orderNumber: string
  status: string
  createdAt: string
  pickupDate: string | null
  deliveryDate: string | null
  branch: { name: string; city: string }
  careNotes: string | null
  items: Array<{ name: string; category: string; quantity: number }>
  updates: Array<{ status: string; note: string | null; createdAt: string }>
}

export const garmentPassportService = {
  async get(token: string) {
    return (await api.get<GarmentPassport>(`/laundry/passports/${encodeURIComponent(token)}`)).data
  },
}
