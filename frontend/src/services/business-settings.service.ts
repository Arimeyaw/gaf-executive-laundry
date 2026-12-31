import api from '../api/axios'

export interface BusinessSettings {
  businessName: string
  location: string
  motto: string
  primaryPhone: string
  secondaryPhone: string
  whatsappNumber: string
  email: string
}

export const defaultBusinessSettings: BusinessSettings = {
  businessName: 'GAF Executive Laundry',
  location: 'Madina Astro Turf, near Transformer, Accra, Ghana',
  motto: 'Fresh Clothes. Spotless Spaces. Everyday Style.',
  primaryPhone: '+233500220809',
  secondaryPhone: '+233542750800',
  whatsappNumber: '233500220809',
  email: '',
}

export const businessSettingsService = {
  async getAdmin() {
    return (await api.get<Partial<BusinessSettings>>('/admin/settings')).data
  },
  async update(payload: BusinessSettings) {
    return (await api.patch('/admin/settings', payload)).data
  },
  async getPublic() {
    return (await api.get<Partial<BusinessSettings>>('/business/settings')).data
  },
}
