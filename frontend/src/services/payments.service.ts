import api from '../api/axios'

export interface Payment {
  id: string
  reference: string
  userId: string
  amount: number | string
  currency: string
  method: string
  status: string
  paidAt?: string | null
  createdAt: string
  updatedAt?: string
  laundryOrder?: {
    id: string
  } | null
  productOrder?: {
    id: string
  } | null
  customer?: {
    id?: string
    firstName?: string
    lastName?: string
    email?: string
    phone?: string
  } | null
  user?: {
    firstName?: string
    lastName?: string
    email?: string
  } | null
}

export interface PaymentFilters {
  page?: number
  limit?: number
  search?: string
  status?: string
  method?: string
}

export const paymentsService = {
  async getPayments(filters: PaymentFilters = {}) {
    const response = await api.get('/payments', {
      params: filters,
    })

    return response.data
  },

  async getStatistics() {
    const response = await api.get('/payments/statistics')
    return response.data
  },

  async getPayment(id: string) {
    const response = await api.get(`/payments/${id}`)
    return response.data
  },

  async updateStatus(id: string, status: string) {
    const response = await api.patch(`/payments/${id}/status`, {
      status,
    })

    return response.data
  },
}
