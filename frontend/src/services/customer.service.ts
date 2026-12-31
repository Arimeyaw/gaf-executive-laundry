import api from '../api/axios'
import type { LaundryPackage } from './laundry.service'

export interface CleaningService { id: string; name: string; description: string | null; price: string }
export interface CustomerAddress { id: string; label: string | null; addressLine: string; city: string; region: string; landmark: string | null; isDefault: boolean }
export interface ShopProduct { id: string; name: string; description: string | null; price: string; stock: number; imageUrl: string | null; category: { id: string; name: string } }
export interface CartLine { id: string; itemType: 'PRODUCT' | 'LAUNDRY'; quantity: number; unitPrice: string; lineTotal: string; product: ShopProduct | null; laundryPackage: LaundryPackage | null }
export interface Cart { id: string; items: CartLine[]; itemCount: number; subtotal: string }

export const customerService = {
  async cleaningServices() { return (await api.get<CleaningService[]>('/customer/cleaning/services')).data },
  async cleaningBookings() { return (await api.get('/customer/cleaning/bookings')).data },
  async createCleaningBooking(payload: { branchId: string; scheduledAt: string; notes?: string; items: Array<{ serviceId: string; quantity: number }> }) { return (await api.post('/customer/cleaning/bookings', payload)).data },
  async products() { return (await api.get<ShopProduct[]>('/customer/products')).data },
  async cart() { return (await api.get<Cart>('/customer/cart')).data },
  async addToCart(productId: string, quantity = 1) { return (await api.post<Cart>('/customer/cart/items', { productId, quantity })).data },
  async addLaundryToCart(laundryPackageId: string, quantity = 1) { return (await api.post<Cart>('/customer/cart/items', { laundryPackageId, quantity })).data },
  async updateCart(itemType: CartLine['itemType'], itemId: string, quantity: number) { return (await api.patch<Cart>(`/customer/cart/items/${itemType.toLowerCase()}/${itemId}`, { quantity })).data },
  async checkout(payload: { branchId: string; addressId?: string; pickupDate?: string; notes?: string }) { return (await api.post('/customer/orders', payload)).data },
  async orders() { return (await api.get('/customer/orders')).data },
  async notifications() { return (await api.get('/customer/notifications')).data },
  async readNotification(id: string) { return (await api.patch(`/customer/notifications/${id}/read`)).data },
  async addresses() { return (await api.get('/addresses')).data },
  async createAddress(payload: Omit<CustomerAddress, 'id' | 'isDefault'> & { isDefault?: boolean }) { return (await api.post('/addresses', payload)).data },
  async updateAddress(id: string, payload: Partial<Omit<CustomerAddress, 'id'>>) { return (await api.patch(`/addresses/${id}`, payload)).data },
  async deleteAddress(id: string) { return (await api.delete(`/addresses/${id}`)).data },
  async setDefaultAddress(id: string) { return (await api.patch(`/addresses/${id}/default`)).data },
  async profile() { return (await api.get('/users/me')).data.user },
  async updateProfile(payload: { firstName: string; lastName: string; phone?: string }) { return (await api.patch('/users/me', payload)).data },
  async changePassword(currentPassword: string, newPassword: string) { return (await api.patch('/users/me/password', { currentPassword, newPassword })).data },
}
