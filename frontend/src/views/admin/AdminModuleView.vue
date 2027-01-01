<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { AlertCircle, Check, Construction, PackagePlus, Pencil, RefreshCw, Save, Tags } from 'lucide-vue-next'
import { adminCatalogService, type CatalogCategory, type ManagedCleaningService, type ManagedProduct } from '../../services/admin-catalog.service'
import { getErrorMessage } from '../../services/auth.service'
import { adminOperationsService, type BranchPayload, type ManagedBranch } from '../../services/admin-operations.service'
import { businessSettingsService, defaultBusinessSettings, type BusinessSettings } from '../../services/business-settings.service'
import AdminImagePicker from '../../components/AdminImagePicker.vue'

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
const branches = ref<ManagedBranch[]>([]); const operationsRows = ref<Record<string, any>[]>([])
const loading = ref(false); const saving = ref(false); const error = ref(''); const success = ref('')
const productImageUploading = ref(false)
const productForm = reactive({ name: '', categoryId: '', price: '', stock: 0, description: '', imageUrl: '' })
const categoryForm = reactive({ name: '', description: '' })
const cleaningForm = reactive({ name: '', description: '', price: '' })
const branchForm = reactive<BranchPayload>({ name: '', code: '', address: '', city: '', region: '', phone: '', email: '' })
const editingProductId = ref(''); const editingCleaningId = ref('')
const editingBranchId = ref('')
const editingCategoryId = ref('')
const operationStatus = ref('')
const operationSearch = ref('')
const settingsForm = reactive<BusinessSettings>({ ...defaultBusinessSettings })
const passportNoteDrafts = reactive<Record<string, string>>({})
const savingPassportNoteId = ref('')
const statusOptions = ['PENDING', 'CONFIRMED', 'PROCESSING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED']
const visibleOperationsRows = computed(() => {
  const query = operationSearch.value.trim().toLowerCase()
  if (!query) return operationsRows.value
  return operationsRows.value.filter(row => {
    const customer = getRowCustomer(row)
    const haystack = [row.bookingNumber, row.orderNumber, row.trackingNumber, row.status, customer?.firstName, customer?.lastName, customer?.email, ...((row.items || []).map((item: Record<string, any>) => item.service?.name || item.package?.name || item.product?.name))].join(' ').toLowerCase()
    return haystack.includes(query)
  })
})

async function load() {
  if (!['products', 'cleaning', 'branches', 'bookings', 'laundry-orders', 'product-orders', 'deliveries', 'settings'].includes(moduleName.value)) return
  loading.value = true; error.value = ''
  try {
    if (moduleName.value === 'products') [products.value, categories.value] = await Promise.all([adminCatalogService.products(), adminCatalogService.categories()])
    else if (moduleName.value === 'cleaning') cleaning.value = await adminCatalogService.cleaningServices()
    else if (moduleName.value === 'branches') branches.value = await adminOperationsService.branches()
    else if (moduleName.value === 'bookings') operationsRows.value = await adminOperationsService.cleaningBookings(operationStatus.value || undefined)
    else if (moduleName.value === 'laundry-orders') operationsRows.value = await adminOperationsService.laundryOrders(operationStatus.value || undefined)
    else if (moduleName.value === 'product-orders') operationsRows.value = await adminOperationsService.productOrders(operationStatus.value || undefined)
    else if (moduleName.value === 'deliveries') operationsRows.value = await adminOperationsService.deliveries(operationStatus.value || undefined)
    else if (moduleName.value === 'settings') Object.assign(settingsForm, defaultBusinessSettings, await businessSettingsService.getAdmin())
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
function editBranch(branch: ManagedBranch) { editingBranchId.value = branch.id; Object.assign(branchForm, branch) }
function clearBranch() { editingBranchId.value = ''; Object.assign(branchForm, { name: '', code: '', address: '', city: '', region: '', phone: '', email: '' }) }
function editCategory(category: CatalogCategory) { editingCategoryId.value = category.id; Object.assign(categoryForm, { name: category.name, description: category.description || '' }) }
function clearCategory() { editingCategoryId.value = ''; Object.assign(categoryForm, { name: '', description: '' }) }
function getRowCustomer(row: Record<string, any>) { return row.user || row.laundryOrder?.user || row.productOrder?.user || row.cleaningBooking?.user || null }
function getRowReference(row: Record<string, any>) { return row.bookingNumber || row.orderNumber || row.trackingNumber || row.laundryOrder?.orderNumber || row.productOrder?.orderNumber || row.id }
function getRowDetail(row: Record<string, any>) {
  if (Array.isArray(row.items)) return row.items.map((item: Record<string, any>) => `${item.quantity} × ${item.service?.name || item.package?.name || item.product?.name || 'Item'}`).join(', ')
  if (row.laundryOrder?.items?.length) return `Laundry · ${row.laundryOrder.items.map((item: Record<string, any>) => `${item.quantity} × ${item.package?.name || 'Package'}`).join(', ')}`
  if (row.productOrder?.items?.length) return `Shop · ${row.productOrder.items.map((item: Record<string, any>) => `${item.quantity} × ${item.product?.name || 'Product'}`).join(', ')}`
  if (row.laundryOrder) return `Laundry order ${row.laundryOrder.orderNumber}`
  if (row.productOrder) return `Product order ${row.productOrder.orderNumber}`
  return row.deliveryAddress || '—'
}
function getRowAmount(row: Record<string, any>) { return row.totalAmount ?? row.laundryOrder?.totalAmount ?? row.productOrder?.totalAmount ?? null }
function operationStatusClass(status: string) {
  if (['COMPLETED', 'DELIVERED'].includes(status)) return 'operation-status-complete'
  if (['CANCELLED', 'FAILED'].includes(status)) return 'operation-status-problem'
  return 'operation-status-active'
}
async function updateOperationStatus(kind: string, id: string, event: Event) {
  const status = (event.target as HTMLSelectElement).value
  if (!status) return
  const handlers: Record<string, (rowId: string, value: string) => Promise<unknown>> = {
    bookings: adminOperationsService.updateCleaningBookingStatus,
    'laundry-orders': adminOperationsService.updateLaundryOrderStatus,
    'product-orders': adminOperationsService.updateProductOrderStatus,
    deliveries: adminOperationsService.updateDeliveryStatus,
  }
  await act(() => handlers[kind](id, status), 'Status updated and customer notified.')
}
async function addPassportNote(row: Record<string, any>) {
  const note = (passportNoteDrafts[row.id] || '').trim()
  if (note.length < 3) { error.value = 'Write a care update of at least 3 characters.'; return }
  savingPassportNoteId.value = row.id
  error.value = ''
  success.value = ''
  try {
    await adminOperationsService.addLaundryPassportUpdate(row.id, note)
    passportNoteDrafts[row.id] = ''
    success.value = 'Care update added to the passport and customer notified.'
    await load()
  } catch (cause) { error.value = getErrorMessage(cause) }
  finally { savingPassportNoteId.value = '' }
}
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
        <label>Description<textarea v-model="productForm.description" maxlength="2000" rows="3"/></label><AdminImagePicker v-model="productForm.imageUrl" label="Marketplace photo" @uploading-change="productImageUploading = $event"/><details class="image-url-fallback"><summary>Or paste an image URL</summary><input v-model="productForm.imageUrl" type="url" placeholder="https://…"/></details>
        <div class="catalog-form-actions"><button class="catalog-submit" :disabled="saving || productImageUploading || !categories.length"><Save :size="16"/>{{ productImageUploading ? 'Uploading photo…' : saving ? 'Saving…' : editingProductId ? 'Save product' : 'Add product' }}</button><button v-if="editingProductId" type="button" class="catalog-cancel" @click="clearProduct">Cancel</button></div>
        <p v-if="!categories.length" class="catalog-hint">Create a category below before adding products.</p>
      </form>
      <form class="catalog-panel compact-panel" @submit.prevent="act(async () => { if (editingCategoryId) await adminCatalogService.updateCategory(editingCategoryId, categoryForm); else await adminCatalogService.createCategory(categoryForm); clearCategory() }, editingCategoryId ? 'Category updated.' : 'Category created.')">
        <h2><Tags :size="19"/>{{ editingCategoryId ? 'Edit category' : 'Product categories' }}</h2><label>Category name<input v-model="categoryForm.name" required maxlength="80"/></label><label>Description<input v-model="categoryForm.description" maxlength="500"/></label><div class="catalog-form-actions"><button class="catalog-submit" :disabled="saving">{{ editingCategoryId ? 'Save category' : 'Add category' }}</button><button v-if="editingCategoryId" type="button" class="catalog-cancel" @click="clearCategory">Cancel</button></div><div class="category-list"><span v-for="category in categories" :key="category.id"><b>{{ category.name }}</b><button type="button" class="catalog-action" @click="editCategory(category)">Edit</button></span><small v-if="!categories.length">No categories yet.</small></div>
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

  <section v-else-if="moduleName === 'branches'" class="catalog-page">
    <span class="eyebrow">BUSINESS MANAGEMENT</span><h1>{{ page.title }}</h1><p>{{ page.description }}</p><div v-if="error" class="catalog-message danger">{{ error }}</div><div v-if="success" class="catalog-message good">{{ success }}</div>
    <form class="catalog-panel branch-form" @submit.prevent="act(async () => { if (editingBranchId) await adminOperationsService.updateBranch(editingBranchId, branchForm); else await adminOperationsService.createBranch(branchForm); clearBranch() }, editingBranchId ? 'Branch updated.' : 'Branch created.')"><h2>{{ editingBranchId ? 'Edit branch' : 'Add a branch' }}</h2><div class="branch-form-grid"><label>Name<input v-model="branchForm.name" required maxlength="150"/></label><label>Branch code<input v-model="branchForm.code" required maxlength="20"/></label><label>Address<input v-model="branchForm.address" required maxlength="150"/></label><label>City<input v-model="branchForm.city" required maxlength="100"/></label><label>Region<input v-model="branchForm.region" required maxlength="100"/></label><label>Phone<input v-model="branchForm.phone" maxlength="30"/></label><label>Email<input v-model="branchForm.email" type="email" maxlength="254"/></label></div><div class="catalog-form-actions"><button class="catalog-submit" :disabled="saving">{{ saving ? 'Saving…' : editingBranchId ? 'Save changes' : 'Create branch' }}</button><button v-if="editingBranchId" type="button" class="catalog-cancel" @click="clearBranch">Cancel</button></div></form>
    <section class="catalog-panel catalog-table-panel"><h2>Branches</h2><div v-if="loading" class="catalog-empty">Loading branches…</div><div v-else-if="!branches.length" class="catalog-empty">No branches found.</div><div v-else class="catalog-table-wrap"><table><thead><tr><th>Branch</th><th>Location</th><th>Contact</th><th>Status</th><th>Actions</th></tr></thead><tbody><tr v-for="branch in branches" :key="branch.id"><td><strong>{{ branch.name }}</strong><small>{{ branch.code }}</small></td><td>{{ branch.address }}, {{ branch.city }}, {{ branch.region }}</td><td>{{ branch.phone || '—' }}<small>{{ branch.email || '' }}</small></td><td><span :class="branch.isActive ? 'catalog-active' : 'catalog-inactive'">{{ branch.isActive ? 'Active' : 'Inactive' }}</span></td><td><button class="catalog-action" @click="editBranch(branch)">Edit</button><button class="catalog-action" @click="act(() => adminOperationsService.setBranchActive(branch.id, !branch.isActive), branch.isActive ? 'Branch deactivated.' : 'Branch activated.')">{{ branch.isActive ? 'Deactivate' : 'Activate' }}</button></td></tr></tbody></table></div></section>
  </section>
  <section v-else-if="['bookings', 'laundry-orders', 'product-orders', 'deliveries'].includes(moduleName)" class="catalog-page">
    <span class="eyebrow">BUSINESS OPERATIONS</span><h1>{{ page.title }}</h1><p>{{ page.description }} Status changes notify the customer.</p><div v-if="error" class="catalog-message danger">{{ error }}</div><div v-if="success" class="catalog-message good">{{ success }}</div>
    <div class="operation-filters"><label>Filter by status<select v-model="operationStatus" @change="load"><option value="">All statuses</option><option v-for="status in (moduleName === 'bookings' ? ['PENDING','CONFIRMED','IN_PROGRESS','COMPLETED','CANCELLED'] : moduleName === 'deliveries' ? ['PENDING','ASSIGNED','PICKED_UP','IN_TRANSIT','DELIVERED','FAILED'] : statusOptions)" :key="status" :value="status">{{ status.replaceAll('_', ' ') }}</option></select></label><label>Search records<input v-model="operationSearch" type="search" placeholder="Reference, customer or service"/></label></div>
    <section class="catalog-panel operations-panel">
      <div v-if="loading" class="catalog-empty">Loading records…</div>
      <div v-else-if="!visibleOperationsRows.length" class="catalog-empty">{{ operationsRows.length ? 'No records match your search.' : 'No records found.' }}</div>
      <template v-else>
        <div class="catalog-table-wrap operations-desktop-list">
          <table>
            <thead><tr><th>Reference</th><th>Customer</th><th>Order details</th><th>Total</th><th>Status</th><th>Update status</th><th v-if="moduleName === 'laundry-orders'">Care passport</th></tr></thead>
            <tbody>
              <tr v-for="row in visibleOperationsRows" :key="row.id">
                <td><strong>{{ getRowReference(row) }}</strong><small>{{ new Date(row.createdAt).toLocaleString('en-GH') }}</small></td>
                <td><strong>{{ getRowCustomer(row) ? `${getRowCustomer(row).firstName} ${getRowCustomer(row).lastName}`.trim() : 'Customer details unavailable' }}</strong><small>{{ getRowCustomer(row)?.phone || 'No phone number' }}</small><small>{{ getRowCustomer(row)?.email || '' }}</small></td>
                <td>{{ getRowDetail(row) }}<small>{{ row.branch?.name || row.deliveryAddress || '' }}</small></td>
                <td>{{ getRowAmount(row) !== null ? `GH₵ ${Number(getRowAmount(row)).toFixed(2)}` : '—' }}</td>
                <td><span class="operation-status" :class="operationStatusClass(row.status)">{{ row.status.replaceAll('_', ' ') }}</span></td>
                <td><select :value="row.status" :disabled="saving" @change="updateOperationStatus(moduleName, row.id, $event)"><option v-for="status in (moduleName === 'bookings' ? ['PENDING','CONFIRMED','IN_PROGRESS','COMPLETED','CANCELLED'] : moduleName === 'deliveries' ? ['PENDING','ASSIGNED','PICKED_UP','IN_TRANSIT','DELIVERED','FAILED'] : statusOptions)" :key="status" :value="status">{{ status.replaceAll('_', ' ') }}</option></select></td>
                <td v-if="moduleName === 'laundry-orders'" class="passport-note-cell"><textarea v-model="passportNoteDrafts[row.id]" rows="2" maxlength="500" placeholder="Add a care update visible to the customer…"/><button class="catalog-action" :disabled="savingPassportNoteId === row.id" @click="addPassportNote(row)">{{ savingPassportNoteId === row.id ? 'Adding…' : 'Add update' }}</button><small>Shown on the QR passport. Avoid personal contact details.</small></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="operation-card-list">
          <article v-for="row in visibleOperationsRows" :key="row.id" class="operation-card">
            <header class="operation-card-heading"><div><strong>{{ getRowReference(row) }}</strong><small>{{ new Date(row.createdAt).toLocaleString('en-GH') }}</small></div><span class="operation-status" :class="operationStatusClass(row.status)">{{ row.status.replaceAll('_', ' ') }}</span></header>
            <div class="operation-customer"><strong>{{ getRowCustomer(row) ? `${getRowCustomer(row).firstName} ${getRowCustomer(row).lastName}`.trim() : 'Customer details unavailable' }}</strong><a v-if="getRowCustomer(row)?.phone" :href="`tel:${getRowCustomer(row).phone}`">{{ getRowCustomer(row).phone }}</a><a v-if="getRowCustomer(row)?.email" :href="`mailto:${getRowCustomer(row).email}`">{{ getRowCustomer(row).email }}</a></div>
            <dl class="operation-facts"><div><dt>Order details</dt><dd>{{ getRowDetail(row) }}</dd></div><div><dt>{{ moduleName === 'deliveries' ? 'Delivery location' : 'Branch' }}</dt><dd>{{ row.branch?.name || row.deliveryAddress || '—' }}</dd></div><div v-if="getRowAmount(row) !== null"><dt>Total</dt><dd>GH₵ {{ Number(getRowAmount(row)).toFixed(2) }}</dd></div><div v-if="row.scheduledAt || row.pickupDate"><dt>{{ moduleName === 'bookings' ? 'Appointment' : 'Scheduled' }}</dt><dd>{{ new Date(row.scheduledAt || row.pickupDate).toLocaleString('en-GH') }}</dd></div></dl>
            <label class="operation-status-control">Update status<select :value="row.status" :disabled="saving" @change="updateOperationStatus(moduleName, row.id, $event)"><option v-for="status in (moduleName === 'bookings' ? ['PENDING','CONFIRMED','IN_PROGRESS','COMPLETED','CANCELLED'] : moduleName === 'deliveries' ? ['PENDING','ASSIGNED','PICKED_UP','IN_TRANSIT','DELIVERED','FAILED'] : statusOptions)" :key="status" :value="status">{{ status.replaceAll('_', ' ') }}</option></select></label>
            <div v-if="moduleName === 'laundry-orders'" class="operation-passport-note"><label :for="`passport-note-${row.id}`">Add garment care update</label><textarea :id="`passport-note-${row.id}`" v-model="passportNoteDrafts[row.id]" rows="2" maxlength="500" placeholder="Visible to the customer on their care passport"/><button class="catalog-action" :disabled="savingPassportNoteId === row.id" @click="addPassportNote(row)">{{ savingPassportNoteId === row.id ? 'Adding…' : 'Add passport update' }}</button></div>
          </article>
        </div>
      </template>
    </section>
  </section>
  <section v-else-if="moduleName === 'settings'" class="catalog-page">
    <span class="eyebrow">BUSINESS MANAGEMENT</span><h1>{{ page.title }}</h1><p>Update the contact details shown across the customer site.</p>
    <div v-if="error" class="catalog-message danger"><AlertCircle :size="17"/>{{ error }}</div><div v-if="success" class="catalog-message good"><Check :size="17"/>{{ success }}</div>
    <form class="catalog-panel settings-form" @submit.prevent="act(() => businessSettingsService.update(settingsForm), 'Business settings saved.')">
      <h2>Business details</h2><div v-if="loading" class="catalog-empty">Loading settings…</div>
      <template v-else><div class="branch-form-grid"><label>Business name<input v-model="settingsForm.businessName" required maxlength="120"/></label><label>Location<input v-model="settingsForm.location" required maxlength="240"/></label><label>Tagline<input v-model="settingsForm.motto" required maxlength="240"/></label><label>Primary phone<input v-model="settingsForm.primaryPhone" required maxlength="30"/></label><label>Secondary phone<input v-model="settingsForm.secondaryPhone" maxlength="30"/></label><label>WhatsApp number<input v-model="settingsForm.whatsappNumber" required maxlength="20" placeholder="233500220809"/></label><label>Email<input v-model="settingsForm.email" type="email" maxlength="254"/></label></div><button class="catalog-submit" :disabled="saving"><Save :size="16"/>{{ saving ? 'Saving…' : 'Save business details' }}</button></template>
    </form>
  </section>
  <section v-else class="module-page"><span class="eyebrow">BUSINESS MANAGEMENT</span><h1>{{ page.title }}</h1><p>{{ page.description }}</p><div class="module-card"><div class="icon"><Construction :size="25"/></div><h2>Management interface</h2><p>This area is not backed by an existing settings model or API. The other operational modules remain connected to their real records.</p></div></section>
</template>

<style scoped>
.module-page,.catalog-page{padding:5px}.eyebrow{font-size:10px;letter-spacing:1.5px;color:#b69a61;font-weight:700}h1{font-size:28px;color:#14283f;margin:9px 0}section>p{font-size:13px;color:#77818c}.module-card,.catalog-panel{margin-top:18px;background:#fff;border:1px solid #e9ecef;padding:22px}.module-card{max-width:650px;padding:35px}.icon{width:50px;height:50px;background:#f4f0e8;color:#9a7e4d;display:grid;place-items:center;margin-bottom:20px}.module-card h2,.catalog-panel h2{font-size:17px;color:#14283f;margin:0 0 15px}.module-card p{font-size:13px;color:#77818c;line-height:1.7}.endpoint{margin:20px 0;padding:12px;background:#f6f7f8;font-size:12px;color:#14283f}.note{font-size:11px!important}.catalog-columns{display:grid;grid-template-columns:1.3fr .8fr;gap:14px}.catalog-panel h2{display:flex;align-items:center;gap:8px}.catalog-panel label{display:grid;gap:6px;margin:12px 0;color:#536170;font-size:12px;font-weight:600}.catalog-panel input,.catalog-panel select,.catalog-panel textarea{box-sizing:border-box;width:100%;padding:10px;border:1px solid #dfe4e8;background:#fff;color:#253346;font:inherit;font-weight:400}.catalog-form-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}.catalog-submit,.catalog-cancel,.catalog-refresh,.catalog-action{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:9px 12px;border:1px solid #14283f;background:#14283f;color:white;font-size:12px;cursor:pointer}.catalog-submit:disabled{opacity:.55}.catalog-cancel,.catalog-refresh,.catalog-action{border-color:#dfe4e8;background:#fff;color:#34495e}.catalog-form-actions{display:flex;align-items:center;gap:10px}.catalog-hint,.category-list small{font-size:11px;color:#77818c}.category-list{display:flex;flex-wrap:wrap;gap:7px;margin-top:17px}.category-list span{padding:6px 8px;background:#f5f2eb;color:#6f5c37;font-size:11px}.catalog-table-panel{margin-top:16px}.catalog-table-heading{display:flex;align-items:center;justify-content:space-between}.catalog-table-wrap{overflow:auto}.catalog-table-wrap table{width:100%;border-collapse:collapse;font-size:12px;text-align:left}.catalog-table-wrap th{padding:11px 9px;color:#77818c;border-bottom:1px solid #e9ecef;font-size:10px;text-transform:uppercase}.catalog-table-wrap td{padding:12px 9px;border-bottom:1px solid #edf0f2;color:#465464;vertical-align:top}.catalog-table-wrap td strong,.catalog-table-wrap td small{display:block}.catalog-table-wrap td small{max-width:250px;margin-top:4px;color:#77818c;font-size:10px}.catalog-action{margin-right:5px;padding:7px 8px;font-size:10px}.catalog-active,.catalog-inactive{display:inline-block;padding:5px 7px;background:#eff7f0;color:#30663d;font-size:10px}.catalog-inactive{background:#f1f2f3;color:#6a7480}.catalog-empty{padding:18px 0;color:#77818c;font-size:12px;line-height:1.6}.catalog-message{display:flex;align-items:center;gap:8px;margin-top:14px;padding:11px 13px;font-size:12px}.catalog-message.danger{background:#fff1f0;color:#943c36}.catalog-message.good{background:#eff7f0;color:#30663d}.cleaning-admin-form{max-width:650px}.compact-panel{margin-top:18px}.catalog-refresh{font-size:11px}@media(max-width:850px){.catalog-columns{grid-template-columns:1fr}}@media(max-width:560px){.catalog-form-row{grid-template-columns:1fr}.catalog-panel{padding:16px}.catalog-table-wrap table{min-width:650px}}
.branch-form{max-width:900px}.branch-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}.branch-form-grid label{display:grid;gap:6px;margin:10px 0;color:#536170;font-size:12px}.branch-form-grid input{padding:10px;border:1px solid #dfe4e8}.catalog-table-wrap select{padding:7px;border:1px solid #dfe4e8;background:white;color:#34495e;font-size:11px}@media(max-width:560px){.branch-form-grid{grid-template-columns:1fr}}
</style>
<style scoped>
.image-url-fallback{margin:2px 0 14px;color:#647386;font-size:11px}.image-url-fallback summary{width:max-content;cursor:pointer}.image-url-fallback input{margin-top:8px}.catalog-panel,.module-card{border-radius:10px;box-shadow:0 8px 24px rgba(20,40,63,.035)}.catalog-panel input:focus,.catalog-panel select:focus,.catalog-panel textarea:focus{outline:3px solid rgba(182,154,97,.2);border-color:#b69a61}.catalog-submit,.catalog-cancel,.catalog-refresh,.catalog-action{border-radius:5px;transition:background .16s ease,transform .16s ease}.catalog-submit:hover:not(:disabled){background:#203e5c;transform:translateY(-1px)}.catalog-page>h1{font-size:clamp(25px,3vw,34px)}.passport-note-cell{min-width:250px}.passport-note-cell textarea{box-sizing:border-box;width:100%;min-height:60px;padding:9px;border:1px solid #dfe4e8;border-radius:6px;resize:vertical;font:400 11px/1.5 inherit}.passport-note-cell>small{display:block;max-width:225px;margin-top:7px;color:#788491;font-size:9px;line-height:1.4}.passport-note-cell .catalog-action{margin-top:7px}
</style>
<style scoped>
.operation-filters{display:grid;grid-template-columns:minmax(190px,.7fr) minmax(240px,1.3fr);gap:12px;margin:20px 0 15px}.operation-filters label,.operation-status-control{display:grid;gap:7px;color:#5d6a78;font-size:11px;font-weight:700}.operation-filters select,.operation-filters input,.operation-status-control select{box-sizing:border-box;width:100%;min-height:42px;padding:0 12px;border:1px solid #dfe4e8;border-radius:6px;background:#fff;color:#253346;font:500 12px 'DM Sans',sans-serif}.operations-panel{padding:0;overflow:hidden}.operations-desktop-list table{min-width:1060px}.operations-desktop-list td{vertical-align:top}.operations-desktop-list td strong,.operations-desktop-list td small{display:block}.operations-desktop-list td small{margin-top:4px;color:#7a8792;font-size:10px}.operation-status{display:inline-flex;align-items:center;min-height:25px;padding:4px 8px;border-radius:4px;font-size:9px;font-weight:800;letter-spacing:.3px;white-space:nowrap}.operation-status-active{background:#f6f2e9;color:#826a3f}.operation-status-complete{background:#eaf5ee;color:#34724d}.operation-status-problem{background:#fbefee;color:#a74b43}.operation-card-list{display:none}
@media(max-width:760px){.operation-filters{grid-template-columns:1fr;gap:10px;margin:17px 0 13px}.operations-panel{padding:0;border:0;background:transparent;box-shadow:none;overflow:visible}.operations-desktop-list{display:none}.operation-card-list{display:grid;gap:11px}.operation-card{padding:16px;background:#fff;border:1px solid #e5e9ed;border-radius:9px;box-shadow:0 4px 14px rgba(20,40,63,.04)}.operation-card-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding-bottom:12px;border-bottom:1px solid #edf0f2}.operation-card-heading>div{min-width:0}.operation-card-heading strong{display:block;overflow-wrap:anywhere;color:#14283f;font-size:13px}.operation-card-heading small{display:block;margin-top:4px;color:#7b8792;font-size:10px}.operation-customer{display:grid;gap:5px;padding:12px 0;border-bottom:1px solid #edf0f2}.operation-customer strong{color:#253346;font-size:13px}.operation-customer a{width:max-content;max-width:100%;overflow-wrap:anywhere;color:#667687;font-size:11px;text-decoration:none}.operation-facts{display:grid;gap:10px;margin:12px 0}.operation-facts>div{display:grid;grid-template-columns:90px minmax(0,1fr);gap:10px}.operation-facts dt{color:#87919b;font-size:10px}.operation-facts dd{margin:0;color:#334456;font-size:11px;line-height:1.45;overflow-wrap:anywhere}.operation-facts>div:first-child dd{font-weight:600}.operation-status-control{margin-top:13px;padding-top:12px;border-top:1px solid #edf0f2}.operation-status-control select{min-height:44px}.operation-passport-note{display:grid;gap:8px;margin-top:13px;padding-top:12px;border-top:1px solid #edf0f2}.operation-passport-note label{color:#5d6a78;font-size:11px;font-weight:700}.operation-passport-note textarea{box-sizing:border-box;width:100%;min-height:65px;padding:10px;border:1px solid #dfe4e8;border-radius:6px;resize:vertical;font:12px/1.5 'DM Sans',sans-serif}.operation-passport-note .catalog-action{width:max-content;min-height:39px}}
</style>
