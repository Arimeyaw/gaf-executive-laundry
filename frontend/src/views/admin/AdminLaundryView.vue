<script setup lang="ts">
import { onMounted, ref } from 'vue'
import api from '../../api/axios'
import { Plus, RefreshCw } from 'lucide-vue-next'
import AdminImagePicker from '../../components/AdminImagePicker.vue'

const packages = ref<any[]>([])
const loading = ref(false)
const error = ref('')
const success = ref('')
const showForm = ref(false)
const saving = ref(false)
const imageUploading = ref(false)
const editingId = ref('')

const form = ref({
  name: '',
  description: '',
  category: 'WASHING_DRYING',
  price: 0,
  turnaroundHours: 24,
  includes: '',
  imageUrl: '',
  isFeatured: false
})

async function loadPackages() {
  loading.value = true
  error.value = ''
  try {
    const response = await api.get('/laundry/admin/packages')
    packages.value = response.data
  } catch (e: any) {
    error.value = e.response?.data?.message || 'Could not load laundry packages.'
  } finally {
    loading.value = false
  }
}

async function createPackage() {
  error.value = ''
  success.value = ''

  if (!form.value.name.trim() || form.value.price <= 0) {
    error.value = 'Enter a package name and a valid price.'
    return
  }

  saving.value = true
  try {
    const payload = {
      ...form.value,
      includes: form.value.includes.split('\n').map(x => x.trim()).filter(Boolean)
    }
    if (editingId.value) await api.patch(`/laundry/packages/${editingId.value}`, payload)
    else await api.post('/laundry/packages', payload)

    success.value = editingId.value ? 'Laundry package updated successfully.' : 'Laundry package created successfully.'
    showForm.value = false
    editingId.value = ''
    form.value = { name:'',description:'',category:'WASHING_DRYING',price:0,turnaroundHours:24,includes:'',imageUrl:'',isFeatured:false }
    await loadPackages()
  } catch (e: any) {
    error.value = e.response?.data?.message || 'Could not create package.'
  } finally {
    saving.value = false
  }
}

function editPackage(item: any) {
  editingId.value = item.id
  form.value = { name: item.name, description: item.description || '', category: item.category, price: Number(item.price), turnaroundHours: item.turnaroundHours || 24, includes: (item.includes || []).join('\n'), imageUrl: item.imageUrl || '', isFeatured: item.isFeatured }
  showForm.value = true
}

async function togglePackage(item: any) {
  error.value = ''; success.value = ''
  try {
    await api.patch(`/laundry/packages/${item.id}/status`, { isActive: !item.isActive })
    success.value = item.isActive ? 'Package hidden from customers.' : 'Package is now available to customers.'
    await loadPackages()
  } catch (e: any) {
    error.value = e.response?.data?.message || 'Could not update package availability.'
  }
}

onMounted(loadPackages)
</script>

<template>
  <section>
    <div class="heading">
      <div><span class="eyebrow">LAUNDRY OPERATIONS</span><h1>Laundry Packages</h1><p>Manage the services and packages offered to customers.</p></div>
      <div class="heading-actions"><button class="refresh" @click="loadPackages"><RefreshCw :size="15"/> Refresh</button><button class="primary" @click="showForm=!showForm"><Plus :size="16"/> New package</button></div>
    </div>

    <div v-if="error" class="message error">{{ error }}</div>
    <div v-if="success" class="message success">{{ success }}</div>

    <div v-if="showForm" class="form-panel">
      <h2>{{ editingId ? 'Edit laundry package' : 'Create laundry package' }}</h2>
      <form @submit.prevent="createPackage">
        <div class="form-grid">
          <label>Package name<input v-model="form.name" required placeholder="Standard Wash & Dry"/></label>
          <label>Category<select v-model="form.category"><option>WASHING_DRYING</option><option>WASHING_IRONING</option><option>IRONING</option><option>DRY_CLEANING</option><option>FOLDING</option><option>PREMIUM_CARE</option></select></label>
          <label>Price (GHS)<input v-model.number="form.price" type="number" min="0.01" step="0.01" required/></label>
          <label>Turnaround hours<input v-model.number="form.turnaroundHours" type="number" min="1"/></label>
          <label class="wide">Description<textarea v-model="form.description" rows="3"></textarea></label>
          <label class="wide">What's included (one item per line)<textarea v-model="form.includes" rows="4"></textarea></label>
          <div class="wide"><AdminImagePicker v-model="form.imageUrl" label="Package photo" @uploading-change="imageUploading = $event"/><details class="image-url-fallback"><summary>Or paste an image URL</summary><input v-model="form.imageUrl" type="url" placeholder="https://…"/></details></div>
          <label class="check"><input v-model="form.isFeatured" type="checkbox"/> Featured package</label>
        </div>
        <div class="form-actions"><button type="button" class="refresh" @click="showForm=false;editingId=''">Cancel</button><button class="primary" :disabled="saving || imageUploading">{{ imageUploading ? 'Uploading photo…' : saving ? 'Saving…' : editingId ? 'Save changes' : 'Save package' }}</button></div>
      </form>
    </div>

    <div class="package-list">
      <div v-if="loading" class="empty">Loading packages...</div>
      <div v-else-if="!packages.length" class="empty">No packages found.</div>
      <article v-for="item in packages" :key="item.id" class="package">
        <div class="package-image"><img v-if="item.imageUrl" :src="item.imageUrl" :alt="item.name"/><Plus v-else :size="22"/></div>
        <div class="package-info"><span>{{ item.category }} · {{ item.isActive ? 'ACTIVE' : 'HIDDEN' }}</span><h2>{{ item.name }}</h2><p>{{ item.description || 'No description provided.' }}</p><small>{{ item.turnaroundHours || 'Flexible' }} turnaround hours</small></div>
        <div class="package-price"><strong>GH₵ {{ Number(item.price).toFixed(2) }}</strong><span v-if="item.isFeatured">FEATURED</span><div class="package-actions"><button @click="editPackage(item)">Edit</button><button @click="togglePackage(item)">{{ item.isActive ? 'Hide' : 'Publish' }}</button></div></div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.heading{display:flex;justify-content:space-between;align-items:center;gap:15px;margin-bottom:25px}.eyebrow{font-size:10px;letter-spacing:1.5px;color:#b69a61;font-weight:700}h1{font-size:28px;color:#14283f;margin:8px 0}.heading p{font-size:13px;color:#77818c}.heading-actions{display:flex;gap:8px}.primary,.refresh{display:flex;align-items:center;gap:7px;padding:11px 14px;border-radius:5px;cursor:pointer}.primary{background:#14283f;color:white;border:1px solid #14283f}.refresh{background:white;color:#14283f;border:1px solid #ddd}.form-panel{background:white;border:1px solid #e9ecef;padding:23px;border-radius:8px;margin-bottom:20px}.form-panel h2{font-size:17px;margin-bottom:20px}.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.form-grid label{font-size:12px;color:#536171;display:flex;flex-direction:column;gap:7px}.form-grid input,.form-grid select,.form-grid textarea{width:100%;padding:11px;border:1px solid #dfe4e8;border-radius:4px;font:inherit}.wide{grid-column:1/-1}.form-grid .check{flex-direction:row;align-items:center}.form-grid .check input{width:auto}.form-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:20px}.package-list{display:grid;gap:12px}.package{background:white;border:1px solid #e9ecef;border-radius:8px;padding:17px;display:flex;align-items:center;gap:18px}.package img{width:85px;height:85px;object-fit:cover;border-radius:6px}.package-info{flex:1}.package-info>span{font-size:9px;color:#9a7e4d;letter-spacing:1px}.package-info h2{font-size:15px;margin:6px 0;color:#14283f}.package-info p{font-size:12px;color:#77818c}.package-info small{display:block;margin-top:7px;color:#77818c}.package-price{text-align:right}.package-price strong,.package-price span{display:block}.package-price strong{color:#14283f}.package-price span{font-size:9px;color:#9a7e4d;margin-top:7px}.message{padding:12px;margin-bottom:15px;border-radius:5px;font-size:12px}.error{background:#fff0ef;color:#a53d37}.success{background:#e6f5ed;color:#258052}.empty{background:white;text-align:center;padding:35px;color:#77818c}@media(max-width:650px){.heading{align-items:flex-start;flex-direction:column}.form-grid{grid-template-columns:1fr}.wide{grid-column:auto}.package{align-items:flex-start}.package-price{min-width:90px}.package img{width:60px;height:60px}}
</style>
<style scoped>
.image-url-fallback{margin:0 0 10px;color:#647386;font-size:11px}.image-url-fallback summary{width:max-content;cursor:pointer}.image-url-fallback input{margin-top:8px}.form-panel,.package{box-shadow:0 8px 24px rgba(20,40,63,.035)}.form-panel,.package{border-radius:12px}.form-grid input:focus,.form-grid select:focus,.form-grid textarea:focus{outline:3px solid rgba(182,154,97,.2);border-color:#b69a61}.primary:hover:not(:disabled){background:#203e5c}.package{min-width:0}.package-image{width:108px;height:94px;flex:none;display:grid;place-items:center;overflow:hidden;border-radius:8px;background:#f1f3f4;color:#9b8250}.package-image img{width:100%;height:100%;object-fit:cover}.package-info{min-width:0}.package-info h2{overflow-wrap:anywhere}.package-info p{line-height:1.6}.package-price{display:grid;justify-items:end;gap:8px}.package-actions{display:flex;gap:7px;margin-top:7px}.package-actions button{min-height:38px;padding:0 12px;border:1px solid #dfe4e8;border-radius:6px;background:#fff;color:#33495f;font:600 11px inherit;cursor:pointer;transition:background .16s ease,border-color .16s ease}.package-actions button:first-child{border-color:#d6dde3}.package-actions button:last-child{border-color:#14283f;background:#14283f;color:#fff}.package-actions button:hover{border-color:#b69a61}.primary:disabled{opacity:.6;cursor:wait}@media(max-width:700px){.heading-actions{width:100%;flex-wrap:wrap}.heading-actions button{flex:1;justify-content:center}.package{display:grid;grid-template-columns:70px minmax(0,1fr);gap:12px;padding:13px}.package-image{width:70px;height:70px}.package-info{grid-column:2;grid-row:1}.package-price{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;text-align:left;min-width:0;border-top:1px solid #edf0f2;padding-top:12px}.package-price strong{white-space:nowrap}.package-actions{margin:0}.package-actions button{min-height:40px}.package-info p{margin:0}.package-info small{font-size:10px}}@media(max-width:380px){.package-info>span{font-size:8px}.package-info h2{font-size:14px}.package-actions button{padding:0 9px}}
</style>
