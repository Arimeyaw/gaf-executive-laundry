import api from '../api/axios'

export interface CatalogCategory { id: string; name: string; description: string | null }
export interface ManagedProduct { id: string; name: string; description: string | null; price: string; stock: number; imageUrl: string | null; isActive: boolean; categoryId: string; category: CatalogCategory }
export interface ManagedCleaningService { id: string; name: string; description: string | null; price: string; isActive: boolean }

export const adminCatalogService = {
  async products() { return (await api.get<ManagedProduct[]>('/admin/catalog/products')).data },
  async categories() { return (await api.get<CatalogCategory[]>('/admin/catalog/categories')).data },
  async createCategory(payload: { name: string; description?: string }) { return (await api.post('/admin/catalog/categories', payload)).data },
  async updateCategory(id: string, payload: Partial<Pick<CatalogCategory, 'name' | 'description'>>) { return (await api.patch(`/admin/catalog/categories/${id}`, payload)).data },
  async createProduct(payload: { name: string; categoryId: string; price: string; stock: number; description?: string; imageUrl?: string }) { return (await api.post('/admin/catalog/products', payload)).data },
  async updateProduct(id: string, payload: Partial<Pick<ManagedProduct, 'name' | 'description' | 'price' | 'stock' | 'imageUrl' | 'categoryId'>>) { return (await api.patch(`/admin/catalog/products/${id}`, payload)).data },
  async setProductActive(id: string, isActive: boolean) { return (await api.patch(`/admin/catalog/products/${id}/status`, { isActive })).data },
  async cleaningServices() { return (await api.get<ManagedCleaningService[]>('/admin/catalog/cleaning-services')).data },
  async createCleaningService(payload: { name: string; description?: string; price: string }) { return (await api.post('/admin/catalog/cleaning-services', payload)).data },
  async updateCleaningService(id: string, payload: Partial<Pick<ManagedCleaningService, 'name' | 'description' | 'price'>>) { return (await api.patch(`/admin/catalog/cleaning-services/${id}`, payload)).data },
  async setCleaningActive(id: string, isActive: boolean) { return (await api.patch(`/admin/catalog/cleaning-services/${id}/status`, { isActive })).data },
}
