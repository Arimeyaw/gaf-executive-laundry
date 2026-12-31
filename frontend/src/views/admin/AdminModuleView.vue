<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { AlertCircle, Check, Construction, PackagePlus, Pencil, RefreshCw, Save, Tags } from 'lucide-vue-next'
import { adminCatalogService, type CatalogCategory, type ManagedCleaningService, type ManagedProduct } from '../../services/admin-catalog.service'
import { getErrorMessage } from '../../services/auth.service'

const route = useRoute()
const modules: Record<string, { title: string; description: string; endpoint: string }> = {
  branches: { title: 'Branches', description: 'Manage business locations and branch information.', endpoint: 'Branch management API' },
  cleaning: { title: 'Cleaning Services', description: 'Manage cleaning service offerings and pricing.', endpoint: 'Cleaning services API' },
  bookings: { title: 'Cleaning Bookings', description: 'Review and manage customer cleaning bookings.', endpoint: 'Cleaning bookings API' },
  'laundry-orders': { title: 'Laundry Orders', description: 'Monitor customer laundry orders and operational progress.', endpoint: 'Laundry order management API' },
  products: { title: 'Products & Inventory', description: 'Manage shop products, categories and inventory.', endpoint: 'Products and categories API' },
  'product-orders': { title: 'Product Orders', description: 'Review customer purchases and product order progress.', endpoint: 'Product orders API' },
  payments: { title: 'Payments', description: 'Monitor transactions and payment statuses.', endpoint: 'Payment management API' },
  deliveries: { title: 'Deliveries', description: 'Manage deliveries and delivery tracking.', endpoint: 'Delivery management API' },
  settings: { title: 'Settings', description: 'Manage business and platform preferences.', endpoint: 'Settings API' },
}
const moduleName = computed(() => String(route.params.module || ''))
const page = computed(() => modules[moduleName.value] || { title: 'Management', description: 'Manage GAF Executive Laundry operations.', endpoint: 'Backend integration' })
const products = ref<ManagedProduct[]>([]); const categories = ref<CatalogCategory[]>([]); const cleaning = ref<ManagedCleaningService[]>([])
const loading = ref(false); const saving = ref(false); const error = ref(''); const success = ref('')
const productForm = reactive({ name: '', categoryId: '', price: '', stock: 0, description: '', imageUrl: '' })
const categoryForm = reactive({ name: '', description: '' })
const cleaningForm = reactive({ name: '', description: '', price: '' })
const editingProductId = ref(''); const editingCleaningId = ref('')

async function load() {
  if (!['products', 'cleaning'].includes(moduleName.value)) return
  loading.value = true; error.value = ''
  try {
    if (moduleName.value === 'products') [products.value, categories.value] = await Promise.all([adminCatalogService.products(), adminCatalogService.categories()])
    else cleaning.value = await adminCatalogService.cleaningServices()
  } catch (cause) { error.value = getErrorMessage(cause) } finally { loading.value = false }
}
async function act(action: () => Promise<unknown>, message: string) {
  saving.value = true; error.value = ''; success.value = ''
  try { await action(); success.value = message; await load() } catch (cause) { error.value = getErrorMessage(cause) } finally { saving.value = false }
}
function editProduct(product: ManagedProduct) {
  editingProductId.value = product.id
  Object.assign(productForm, { name: product.name, categoryId: product.categoryId, price: product.price, stock: product.stock, description: product.description || '', imageUrl: product.imageUrl || '' })
}
function clearProduct() { editingProductId.value = ''; Object.assign(productForm, { name: '', categoryId: categories.value[0]?.id || '', price: '', stock: 0, description: '', imageUrl: '' }) }
function editCleaning(service: ManagedCleaningService) { editingCleaningId.value = service.id; Object.assign(cleaningForm, { name: service.name, description: service.description || '', price: service.price }) }
function clearCleaning() { editingCleaningId.value = ''; Object.assign(cleaningForm, { name: '', description: '', price: '' }) }
watch(moduleName, () => { success.value = ''; void load() })
onMounted(load)
</script>

<template>
  <section v-if="moduleName === 'products'" class="catalog-page">
    <span class="eyebrow">BUSINESS MANAGEMENT</span><h1>{{ page.title }}</h1><p>{{ page.description }}</p>
    <div v-if="error" class="catalog-message danger"><AlertCircle :size="17"/>{{ error }}</div><div v-if="success" class="catalog-message good"><Check :size="17"/>{{ success }}</div>
    <div class="catalog-columns">
      <form class="catalog-panel" @submit.prevent="act(async () => { if (editingProductId) await adminCatalogService.updateProduct(editingProductId, productForm); else await adminCatalogService.createProduct(productForm); clearProduct() }, editingProductId ? 'Product updated.' : 'Product added to the shop.')">
        <h2><PackagePlus :size="19"/>{{ editingProductId ? 'Edit product' : 'Add a product' }}</h2>
        <label>Product name<input v-model="productForm.name" required maxlength="120"/></label>
        <label>Category<select v-model="productForm.categoryId" required><option value="">Choose category</option><option v-for="category in categories" :key="category.id" :value="category.id">{{ category.name }}</option></select></label>
        <div class="catalog-form-row"><label>Price (GHS)<input v-model="productForm.price" type="number" min="0" step="0.01" required/></label><label>Stock<input v-model.number="productForm.stock" type="number" min="0" step="1" required/></label></div>
        <label>Description<textarea v-model="productForm.description" maxlength="2000" rows="3"/></label><label>Product image URL<input v-model="productForm.imageUrl" type="url" placeholder="https://…"/></label>
        <div class="catalog-form-actions"><button class="catalog-submit" :disabled="saving || !categories.length"><Save :size="16"/>{{ saving ? 'Saving…' : editingProductId ? 'Save product' : 'Add product' }}</button><button v-if="editingProductId" type="button" class="catalog-cancel" @click="clearProduct">Cancel</button></div>
        <p v-if="!categories.length" class="catalog-hint">Create a category below before adding products.</p>
      </form>
      <form class="catalog-panel compact-panel" @submit.prevent="act(async () => { await adminCatalogService.createCategory(categoryForm); Object.assign(categoryForm, { name: '', description: '' }) }, 'Category created.')">
        <h2><Tags :size="19"/>Product categories</h2><label>Category name<input v-model="categoryForm.name" required maxlength="80"/></label><label>Description<input v-model="categoryForm.description" maxlength="500"/></label><button class="catalog-submit" :disabled="saving">Add category</button><div class="category-list"><span v-for="category in categories" :key="category.id">{{ category.name }}</span><small v-if="!categories.length">No categories yet.</small></div>
      </form>
    </div>
    <section class="catalog-panel catalog-table-panel"><div class="catalog-table-heading"><h2>Shop inventory</h2><button class="catalog-refresh" @click="load"><RefreshCw :size="15"/>Refresh</button></div><div v-if="loading" class="catalog-empty">Loading inventory…</div><div v-else-if="!products.length" class="catalog-empty">No products are entered yet. Add the business’s real product details above; inactive and out of stock products stay unavailable to customers.</div><div v-else class="catalog-table-wrap"><table><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead><tbody><tr v-for="product in products" :key="product.id"><td><strong>{{ product.name }}</strong><small>{{ product.description }}</small></td><td>{{ product.category.name }}</td><td>GH₵ {{ product.price }}</td><td>{{ product.stock }}</td><td><span :class="product.isActive ? 'catalog-active' : 'catalog-inactive'">{{ product.isActive ? 'Active' : 'Hidden' }}</span></td><td><button class="catalog-action" @click="editProduct(product)"><Pencil :size="14"/>Edit</button><button class="catalog-action" @click="act(() => adminCatalogService.setProductActive(product.id, !product.isActive), product.isActive ? 'Product hidden from the shop.' : 'Product is now available in the shop.')">{{ product.isActive ? 'Hide' : 'Publish' }}</button></td></tr></tbody></table></div></section>
  </section>

  <section v-else-if="moduleName === 'cleaning'" class="catalog-page">
    <span class="eyebrow">BUSINESS MANAGEMENT</span><h1>{{ page.title }}</h1><p>{{ page.description }}</p>
    <div v-if="error" class="catalog-message danger"><AlertCircle :size="17"/>{{ error }}</div><div v-if="success" class="catalog-message good"><Check :size="17"/>{{ success }}</div>
    <form class="catalog-panel cleaning-admin-form" @submit.prevent="act(async () => { if (editingCleaningId) await adminCatalogService.updateCleaningService(editingCleaningId, cleaningForm); else await adminCatalogService.createCleaningService(cleaningForm); clearCleaning() }, editingCleaningId ? 'Cleaning service updated.' : 'Cleaning service added.')"><h2>{{ editingCleaningId ? 'Edit cleaning service' : 'Add a cleaning service' }}</h2><label>Service name<input v-model="cleaningForm.name" required maxlength="120"/></label><label>Description<textarea v-model="cleaningForm.description" maxlength="2000" rows="3"/></label><label>Price (GHS)<input v-model="cleaningForm.price" type="number" min="0" step="0.01" required/></label><div class="catalog-form-actions"><button class="catalog-submit" :disabled="saving">{{ saving ? 'Saving…' : editingCleaningId ? 'Save changes' : 'Add service' }}</button><button v-if="editingCleaningId" type="button" class="catalog-cancel" @click="clearCleaning">Cancel</button></div></form>
    <section class="catalog-panel catalog-table-panel"><h2>Available services</h2><div v-if="loading" class="catalog-empty">Loading services…</div><div v-else-if="!cleaning.length" class="catalog-empty">No cleaning services are entered yet.</div><div v-else class="catalog-table-wrap"><table><thead><tr><th>Service</th><th>Description</th><th>Price</th><th>Status</th><th>Actions</th></tr></thead><tbody><tr v-for="service in cleaning" :key="service.id"><td><strong>{{ service.name }}</strong></td><td>{{ service.description || '—' }}</td><td>GH₵ {{ service.price }}</td><td><span :class="service.isActive ? 'catalog-active' : 'catalog-inactive'">{{ service.isActive ? 'Active' : 'Hidden' }}</span></td><td><button class="catalog-action" @click="editCleaning(service)"><Pencil :size="14"/>Edit</button><button class="catalog-action" @click="act(() => adminCatalogService.setCleaningActive(service.id, !service.isActive), service.isActive ? 'Service hidden from customers.' : 'Service is now available to customers.')">{{ service.isActive ? 'Hide' : 'Publish' }}</button></td></tr></tbody></table></div></section>
  </section>

  <section v-else class="module-page"><span class="eyebrow">BUSINESS MANAGEMENT</span><h1>{{ page.title }}</h1><p>{{ page.description }}</p><div class="module-card"><div class="icon"><Construction :size="25"/></div><h2>Management interface</h2><p>This module is prepared for integration with the corresponding backend API.</p><div class="endpoint">Required integration: {{ page.endpoint }}</div><p class="note">The existing database model is available, but the relevant management endpoints have not yet been supplied. No sample records are being presented as real business data.</p></div></section>
</template>

<style scoped>
.module-page,.catalog-page{padding:5px}.eyebrow{font-size:10px;letter-spacing:1.5px;color:#b69a61;font-weight:700}h1{font-size:28px;color:#14283f;margin:9px 0}section>p{font-size:13px;color:#77818c}.module-card,.catalog-panel{margin-top:18px;background:#fff;border:1px solid #e9ecef;padding:22px}.module-card{max-width:650px;padding:35px}.icon{width:50px;height:50px;background:#f4f0e8;color:#9a7e4d;display:grid;place-items:center;margin-bottom:20px}.module-card h2,.catalog-panel h2{font-size:17px;color:#14283f;margin:0 0 15px}.module-card p{font-size:13px;color:#77818c;line-height:1.7}.endpoint{margin:20px 0;padding:12px;background:#f6f7f8;font-size:12px;color:#14283f}.note{font-size:11px!important}.catalog-columns{display:grid;grid-template-columns:1.3fr .8fr;gap:14px}.catalog-panel h2{display:flex;align-items:center;gap:8px}.catalog-panel label{display:grid;gap:6px;margin:12px 0;color:#536170;font-size:12px;font-weight:600}.catalog-panel input,.catalog-panel select,.catalog-panel textarea{box-sizing:border-box;width:100%;padding:10px;border:1px solid #dfe4e8;background:#fff;color:#253346;font:inherit;font-weight:400}.catalog-form-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}.catalog-submit,.catalog-cancel,.catalog-refresh,.catalog-action{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:9px 12px;border:1px solid #14283f;background:#14283f;color:white;font-size:12px;cursor:pointer}.catalog-submit:disabled{opacity:.55}.catalog-cancel,.catalog-refresh,.catalog-action{border-color:#dfe4e8;background:#fff;color:#34495e}.catalog-form-actions{display:flex;align-items:center;gap:10px}.catalog-hint,.category-list small{font-size:11px;color:#77818c}.category-list{display:flex;flex-wrap:wrap;gap:7px;margin-top:17px}.category-list span{padding:6px 8px;background:#f5f2eb;color:#6f5c37;font-size:11px}.catalog-table-panel{margin-top:16px}.catalog-table-heading{display:flex;align-items:center;justify-content:space-between}.catalog-table-wrap{overflow:auto}.catalog-table-wrap table{width:100%;border-collapse:collapse;font-size:12px;text-align:left}.catalog-table-wrap th{padding:11px 9px;color:#77818c;border-bottom:1px solid #e9ecef;font-size:10px;text-transform:uppercase}.catalog-table-wrap td{padding:12px 9px;border-bottom:1px solid #edf0f2;color:#465464;vertical-align:top}.catalog-table-wrap td strong,.catalog-table-wrap td small{display:block}.catalog-table-wrap td small{max-width:250px;margin-top:4px;color:#77818c;font-size:10px}.catalog-action{margin-right:5px;padding:7px 8px;font-size:10px}.catalog-active,.catalog-inactive{display:inline-block;padding:5px 7px;background:#eff7f0;color:#30663d;font-size:10px}.catalog-inactive{background:#f1f2f3;color:#6a7480}.catalog-empty{padding:18px 0;color:#77818c;font-size:12px;line-height:1.6}.catalog-message{display:flex;align-items:center;gap:8px;margin-top:14px;padding:11px 13px;font-size:12px}.catalog-message.danger{background:#fff1f0;color:#943c36}.catalog-message.good{background:#eff7f0;color:#30663d}.cleaning-admin-form{max-width:650px}.compact-panel{margin-top:18px}.catalog-refresh{font-size:11px}@media(max-width:850px){.catalog-columns{grid-template-columns:1fr}}@media(max-width:560px){.catalog-form-row{grid-template-columns:1fr}.catalog-panel{padding:16px}.catalog-table-wrap table{min-width:650px}}
</style>
