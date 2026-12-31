import api from '../api/axios'

export interface ManagedBranch { id: string; name: string; code: string; address: string; city: string; region: string; phone: string | null; email: string | null; isActive: boolean }
export interface BranchPayload { name: string; code: string; address: string; city: string; region: string; phone?: string; email?: string }

export const adminOperationsService = {
  async branches() { return (await api.get<ManagedBranch[]>('/admin/operations/branches')).data },
  async createBranch(payload: BranchPayload) { return (await api.post('/admin/operations/branches', payload)).data },
  async updateBranch(id: string, payload: BranchPayload) { return (await api.patch(`/admin/operations/branches/${id}`, payload)).data },
  async setBranchActive(id: string, isActive: boolean) { return (await api.patch(`/admin/operations/branches/${id}/status`, { isActive })).data },
  async cleaningBookings(status?: string) { return (await api.get('/admin/operations/cleaning-bookings', { params: status ? { status } : {} })).data },
  async updateCleaningBookingStatus(id: string, status: string) { return (await api.patch(`/admin/operations/cleaning-bookings/${id}/status`, { status })).data },
  async laundryOrders(status?: string) { return (await api.get('/admin/operations/laundry-orders', { params: status ? { status } : {} })).data },
  async updateLaundryOrderStatus(id: string, status: string) { return (await api.patch(`/admin/operations/laundry-orders/${id}/status`, { status })).data },
  async addLaundryPassportUpdate(id: string, note: string) { return (await api.post(`/admin/operations/laundry-orders/${id}/passport-updates`, { note })).data },
  async productOrders(status?: string) { return (await api.get('/admin/operations/product-orders', { params: status ? { status } : {} })).data },
  async updateProductOrderStatus(id: string, status: string) { return (await api.patch(`/admin/operations/product-orders/${id}/status`, { status })).data },
  async deliveries(status?: string) { return (await api.get('/admin/operations/deliveries', { params: status ? { status } : {} })).data },
  async updateDeliveryStatus(id: string, status: string) { return (await api.patch(`/admin/operations/deliveries/${id}/status`, { status })).data },
}
