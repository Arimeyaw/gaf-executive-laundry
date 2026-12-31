<script setup lang="ts">
import { onMounted, ref } from 'vue'
import api from '../../api/axios'
import { Search, RefreshCw } from 'lucide-vue-next'

const users = ref<any[]>([])
const loading = ref(false)
const error = ref('')
const search = ref('')
const role = ref('')
const page = ref(1)
const totalPages = ref(1)

async function loadUsers() {
  loading.value = true
  error.value = ''

  try {
    const response = await api.get('/users', {
      params: { search: search.value || undefined, role: role.value || undefined, page: page.value, limit: 10 }
    })

    users.value = response.data.data || []
    totalPages.value = response.data.pagination?.totalPages || 1
  } catch (e: any) {
    error.value = e.response?.data?.message || 'Could not load users.'
  } finally {
    loading.value = false
  }
}

async function toggleStatus(user: any) {
  const next = !user.isActive
  if (!confirm(`${next ? 'Activate' : 'Deactivate'} ${user.firstName} ${user.lastName}?`)) return

  try {
    await api.patch(`/users/${user.id}/status`, { isActive: next })
    await loadUsers()
  } catch (e: any) {
    alert(e.response?.data?.message || 'Unable to update account.')
  }
}

async function changeRole(user: any) {
  const next = prompt('Enter role: CUSTOMER, ADMIN, MANAGER, STAFF or DELIVERY_AGENT', user.role)
  if (!next || next === user.role) return

  const valid = ['CUSTOMER','ADMIN','MANAGER','STAFF','DELIVERY_AGENT']
  if (!valid.includes(next.toUpperCase())) return alert('Invalid role.')

  try {
    await api.patch(`/users/${user.id}/role`, { role: next.toUpperCase() })
    await loadUsers()
  } catch (e: any) {
    alert(e.response?.data?.message || 'Unable to change role.')
  }
}

onMounted(loadUsers)
</script>

<template>
  <section>
    <div class="admin-page-heading">
      <div><span class="eyebrow">ACCOUNT MANAGEMENT</span><h1>Customers & Users</h1><p>Manage registered platform accounts and access roles.</p></div>
      <button class="admin-button" @click="loadUsers"><RefreshCw :size="16"/> Refresh</button>
    </div>

    <div class="toolbar">
      <div class="search-box"><Search :size="17"/><input v-model="search" placeholder="Search name, email or phone..." @keyup.enter="loadUsers"></div>
      <select v-model="role" @change="loadUsers">
        <option value="">All roles</option>
        <option>CUSTOMER</option><option>ADMIN</option><option>MANAGER</option><option>STAFF</option><option>DELIVERY_AGENT</option>
      </select>
      <button class="admin-button" @click="page=1;loadUsers()">Search</button>
    </div>

    <div v-if="error" class="error-message">{{ error }}</div>

    <div class="admin-panel">
      <div v-if="loading" class="empty">Loading accounts...</div>
      <div v-else-if="!users.length" class="empty">No matching users.</div>
      <div v-else class="table-wrap">
        <table>
          <thead><tr><th>User</th><th>Contact</th><th>Role</th><th>Status</th><th>Registered</th><th>Actions</th></tr></thead>
          <tbody>
            <tr v-for="user in users" :key="user.id">
              <td><strong>{{ user.firstName }} {{ user.lastName }}</strong></td>
              <td>{{ user.email }}<small>{{ user.phone || 'No phone' }}</small></td>
              <td><span class="role-tag">{{ user.role }}</span></td>
              <td><span :class="user.isActive ? 'active' : 'inactive'">{{ user.isActive ? 'Active' : 'Inactive' }}</span></td>
              <td>{{ new Date(user.createdAt).toLocaleDateString() }}</td>
              <td><div class="actions"><button @click="changeRole(user)">Role</button><button @click="toggleStatus(user)">{{ user.isActive ? 'Deactivate' : 'Activate' }}</button></div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="pagination"><button :disabled="page<=1" @click="page--;loadUsers()">Previous</button><span>Page {{ page }} of {{ totalPages }}</span><button :disabled="page>=totalPages" @click="page++;loadUsers()">Next</button></div>
    </div>
  </section>
</template>

<style scoped>
.admin-page-heading{margin-bottom:25px}.eyebrow{font-size:10px;letter-spacing:1.5px;color:#b69a61;font-weight:700}h1{font-size:28px;color:#14283f;margin:8px 0}.admin-page-heading p{font-size:13px;color:#77818c}
.toolbar{display:flex;gap:10px;margin-bottom:18px;flex-wrap:wrap}.search-box{display:flex;align-items:center;gap:8px;background:white;border:1px solid #e2e6e9;padding:0 12px;flex:1;min-width:220px}.search-box input{height:42px;border:0;outline:0;flex:1;min-width:0}.toolbar select{padding:0 12px;border:1px solid #e2e6e9;background:white}.admin-button{background:#14283f;color:white;border:0;padding:11px 18px;border-radius:5px;cursor:pointer}.admin-panel{background:white;border:1px solid #e9ecef;border-radius:8px;padding:18px}.table-wrap{overflow-x:auto}table{width:100%;min-width:850px;border-collapse:collapse;text-align:left;font-size:12px}th{background:#f7f8f9;color:#77818c;font-weight:600}td,th{padding:14px 12px;border-bottom:1px solid #edf0f2}td small{display:block;color:#77818c;margin-top:4px}.role-tag{font-size:10px;background:#f4f0e8;color:#876b3d;padding:5px 7px;border-radius:4px}.active,.inactive{font-size:10px;padding:5px 8px;border-radius:20px}.active{background:#e6f5ed;color:#258052}.inactive{background:#fcebea;color:#b84a43}.actions{display:flex;gap:5px}.actions button{background:white;border:1px solid #ddd;padding:6px 8px;border-radius:4px;font-size:10px;cursor:pointer}.pagination{display:flex;justify-content:flex-end;align-items:center;gap:15px;margin-top:20px;font-size:12px}.pagination button{padding:8px 12px;border:1px solid #ddd;background:white;cursor:pointer}.pagination button:disabled{opacity:.4}.empty{text-align:center;padding:35px;color:#77818c;font-size:13px}.error-message{padding:12px;background:#fff0ef;color:#a53d37;margin-bottom:15px;font-size:13px}
</style>
