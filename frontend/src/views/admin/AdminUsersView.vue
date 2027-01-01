<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import api from '../../api/axios'
import { Search, RefreshCw } from 'lucide-vue-next'

interface ManagedUser {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string | null
  role: string
  isActive: boolean
  emailVerified: boolean
  createdAt: string
  updatedAt: string
}

const users = ref<ManagedUser[]>([])
const loading = ref(false)
const error = ref('')
const search = ref('')
const role = ref('')
const page = ref(1)
const totalPages = ref(1)
const totalUsers = ref(0)
const selectedUser = ref<ManagedUser | null>(null)

function extractUsersPayload(payload: unknown) {
  let current: unknown = payload
  let pagination: { total?: number; totalPages?: number } | undefined
  let topLevelKeys: string[] = []

  for (let depth = 0; depth < 5; depth += 1) {
    if (Array.isArray(current)) return { records: current as ManagedUser[], pagination, topLevelKeys }
    if (!current || typeof current !== 'object') break

    const envelope = current as Record<string, unknown>
    if (depth === 0) topLevelKeys = Object.keys(envelope)
    const meta = envelope.pagination ?? envelope.meta ?? envelope.pageInfo
    if (!pagination && meta && typeof meta === 'object') {
      const value = meta as Record<string, unknown>
      pagination = {
        total: typeof value.total === 'number' ? value.total : undefined,
        totalPages: typeof value.totalPages === 'number' ? value.totalPages : undefined,
      }
    }

    for (const key of ['data', 'users', 'records', 'results', 'items']) {
      if (Array.isArray(envelope[key])) return { records: envelope[key] as ManagedUser[], pagination, topLevelKeys }
    }

    const nested = ['data', 'users', 'result', 'response', 'payload']
      .map((key) => envelope[key])
      .find((value) => value && typeof value === 'object')
    if (!nested) break
    current = nested
  }

  return { records: null, pagination, topLevelKeys }
}

async function loadUsers() {
  loading.value = true
  error.value = ''

  try {
    const response = await api.get('/users', {
      params: { search: search.value || undefined, role: role.value || undefined, page: page.value, limit: 10 }
    })

    const payload = response.data
    const { records, pagination } = extractUsersPayload(payload)
    if (!records) {
      const keys = payload && typeof payload === 'object' ? Object.keys(payload).join(', ') : typeof payload
      throw new Error(`The users API response did not contain an account list (received: ${keys || 'empty response'}).`)
    }
    users.value = records
    totalPages.value = pagination?.totalPages || 1
    totalUsers.value = pagination?.total ?? records.length
  } catch (e: any) {
    error.value = e.response?.data?.message || e.message || 'Could not load users.'
  } finally {
    loading.value = false
  }
}

async function toggleStatus(user: ManagedUser) {
  const next = !user.isActive
  if (!confirm(`${next ? 'Activate' : 'Deactivate'} ${user.firstName} ${user.lastName}?`)) return

  try {
    await api.patch(`/users/${user.id}/status`, { isActive: next })
    await loadUsers()
  } catch (e: any) {
    alert(e.response?.data?.message || 'Unable to update account.')
  }
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-GH', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value))
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') selectedUser.value = null
}

async function changeRole(user: ManagedUser) {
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

onMounted(() => {
  void loadUsers()
  document.addEventListener('keydown', onKeydown)
})
onUnmounted(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <section>
    <div class="admin-page-heading">
      <div><span class="eyebrow">ACCOUNT MANAGEMENT</span><h1>Customers & Users</h1><p>Manage registered platform accounts and access roles.</p></div>
      <button class="admin-button" @click="loadUsers"><RefreshCw :size="16"/> Refresh</button>
    </div>

    <div class="toolbar">
      <div class="search-box"><Search :size="17"/><input v-model="search" placeholder="Search name, email or phone..." @keyup.enter="page=1;loadUsers()"></div>
      <select v-model="role" @change="page=1;loadUsers()">
        <option value="">All roles</option>
        <option>CUSTOMER</option><option>ADMIN</option><option>MANAGER</option><option>STAFF</option><option>DELIVERY_AGENT</option>
      </select>
      <button class="admin-button" @click="page=1;loadUsers()">Search</button>
    </div>

    <div v-if="error" class="error-message">{{ error }}</div>

    <div v-if="loading" class="admin-panel empty">Loading accounts…</div>
    <div v-else-if="!users.length" class="admin-panel empty">No matching users. Try a different name, email, phone number or role.</div>
    <div v-else class="admin-panel users-panel">
      <div class="user-list-heading"><strong>{{ totalUsers.toLocaleString() }} accounts</strong><span>Customer and staff contact details are shown below.</span></div>
      <div class="table-wrap users-table-wrap">
        <table>
          <thead><tr><th>User</th><th>Contact</th><th>Role</th><th>Status</th><th>Registered</th><th>Actions</th></tr></thead>
          <tbody>
            <tr v-for="user in users" :key="user.id">
              <td><strong>{{ user.firstName }} {{ user.lastName }}</strong></td>
              <td><a :href="`mailto:${user.email}`">{{ user.email }}</a><small>{{ user.phone || 'No phone number' }}</small></td>
              <td><span class="role-tag">{{ user.role }}</span></td>
              <td><span :class="user.isActive ? 'active' : 'inactive'">{{ user.isActive ? 'Active' : 'Inactive' }}</span></td>
              <td>{{ formatDate(user.createdAt) }}</td>
              <td><div class="actions"><button class="user-details-button" @click="selectedUser = user">Details</button><button @click="changeRole(user)">Role</button><button @click="toggleStatus(user)">{{ user.isActive ? 'Deactivate' : 'Activate' }}</button></div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="users-card-list">
        <article v-for="user in users" :key="user.id" class="user-card">
          <header><div class="user-card-identity"><span class="user-avatar">{{ user.firstName?.charAt(0) }}{{ user.lastName?.charAt(0) }}</span><div><strong>{{ user.firstName }} {{ user.lastName }}</strong><small>{{ user.role }}</small></div></div><span :class="user.isActive ? 'active' : 'inactive'">{{ user.isActive ? 'Active' : 'Inactive' }}</span></header>
          <a :href="`mailto:${user.email}`">{{ user.email }}</a>
          <a v-if="user.phone" :href="`tel:${user.phone}`">{{ user.phone }}</a>
          <span v-else class="user-no-phone">No phone number</span>
          <div class="user-card-actions"><button class="user-details-button" @click="selectedUser = user">View details</button><button @click="changeRole(user)">Change role</button><button @click="toggleStatus(user)">{{ user.isActive ? 'Deactivate' : 'Activate' }}</button></div>
        </article>
      </div>
      <div class="pagination"><button :disabled="page<=1" @click="page--;loadUsers()">Previous</button><span>Page {{ page }} of {{ totalPages }}</span><button :disabled="page>=totalPages" @click="page++;loadUsers()">Next</button></div>
    </div>

    <div v-if="selectedUser" class="user-modal-backdrop" @click.self="selectedUser = null">
      <section class="user-modal" role="dialog" aria-modal="true" aria-labelledby="user-modal-title">
        <header><div><span class="eyebrow">ACCOUNT DETAILS</span><h2 id="user-modal-title">{{ selectedUser.firstName }} {{ selectedUser.lastName }}</h2></div><button class="user-modal-close" aria-label="Close user details" @click="selectedUser = null">×</button></header>
        <dl><div><dt>Email</dt><dd><a :href="`mailto:${selectedUser.email}`">{{ selectedUser.email }}</a></dd></div><div><dt>Phone</dt><dd><a v-if="selectedUser.phone" :href="`tel:${selectedUser.phone}`">{{ selectedUser.phone }}</a><span v-else>Not provided</span></dd></div><div><dt>Role</dt><dd><span class="role-tag">{{ selectedUser.role }}</span></dd></div><div><dt>Account status</dt><dd>{{ selectedUser.isActive ? 'Active' : 'Inactive' }}</dd></div><div><dt>Email verification</dt><dd>{{ selectedUser.emailVerified ? 'Verified' : 'Not verified' }}</dd></div><div><dt>Registered</dt><dd>{{ formatDate(selectedUser.createdAt) }}</dd></div><div><dt>Last updated</dt><dd>{{ formatDate(selectedUser.updatedAt) }}</dd></div><div><dt>Account ID</dt><dd class="user-id">{{ selectedUser.id }}</dd></div></dl>
        <button class="admin-button user-modal-done" @click="selectedUser = null">Close details</button>
      </section>
    </div>
  </section>
</template>

<style scoped>
.admin-page-heading{margin-bottom:25px}.eyebrow{font-size:10px;letter-spacing:1.5px;color:#b69a61;font-weight:700}h1{font-size:28px;color:#14283f;margin:8px 0}.admin-page-heading p{font-size:13px;color:#77818c}
.toolbar{display:flex;gap:10px;margin-bottom:18px;flex-wrap:wrap}.search-box{display:flex;align-items:center;gap:8px;background:white;border:1px solid #e2e6e9;padding:0 12px;flex:1;min-width:220px}.search-box input{height:42px;border:0;outline:0;flex:1;min-width:0}.toolbar select{padding:0 12px;border:1px solid #e2e6e9;background:white}.admin-button{background:#14283f;color:white;border:0;padding:11px 18px;border-radius:5px;cursor:pointer}.admin-panel{background:white;border:1px solid #e9ecef;border-radius:8px;padding:18px}.table-wrap{overflow-x:auto}table{width:100%;min-width:850px;border-collapse:collapse;text-align:left;font-size:12px}th{background:#f7f8f9;color:#77818c;font-weight:600}td,th{padding:14px 12px;border-bottom:1px solid #edf0f2}td small{display:block;color:#77818c;margin-top:4px}.role-tag{font-size:10px;background:#f4f0e8;color:#876b3d;padding:5px 7px;border-radius:4px}.active,.inactive{font-size:10px;padding:5px 8px;border-radius:20px}.active{background:#e6f5ed;color:#258052}.inactive{background:#fcebea;color:#b84a43}.actions{display:flex;gap:5px}.actions button{background:white;border:1px solid #ddd;padding:6px 8px;border-radius:4px;font-size:10px;cursor:pointer}.pagination{display:flex;justify-content:flex-end;align-items:center;gap:15px;margin-top:20px;font-size:12px}.pagination button{padding:8px 12px;border:1px solid #ddd;background:white;cursor:pointer}.pagination button:disabled{opacity:.4}.empty{text-align:center;padding:35px;color:#77818c;font-size:13px}.error-message{padding:12px;background:#fff0ef;color:#a53d37;margin-bottom:15px;font-size:13px}
</style>
<style scoped>
.user-list-heading{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:14px}.user-list-heading strong{color:#14283f;font-size:14px}.user-list-heading span{color:#7c8792;font-size:11px}.users-table-wrap table{min-width:900px}.users-table-wrap td a{color:#3b566f;text-decoration:none}.users-table-wrap td a:hover{text-decoration:underline}.actions{flex-wrap:wrap}.actions .user-details-button,.user-details-button{border-color:#b69a61;background:#f8f5ed;color:#6f5932;font-weight:700}.users-card-list{display:none}.user-modal-backdrop{position:fixed;inset:0;z-index:110;display:grid;place-items:center;padding:20px;background:rgba(13,25,39,.58)}.user-modal{width:min(480px,100%);max-height:min(90vh,760px);overflow:auto;padding:23px;background:#fff;border:1px solid #e6e9ec;border-radius:12px;box-shadow:0 22px 65px rgba(12,24,38,.25)}.user-modal>header{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding-bottom:17px;border-bottom:1px solid #edf0f2}.user-modal h2{margin:6px 0 0;color:#14283f;font-size:21px}.user-modal-close{width:36px;height:36px;border:1px solid #e3e7ea;border-radius:50%;background:#fff;color:#64717f;font-size:22px;cursor:pointer}.user-modal dl{display:grid;gap:0;margin:4px 0 18px}.user-modal dl>div{display:grid;grid-template-columns:140px minmax(0,1fr);gap:12px;padding:12px 0;border-bottom:1px solid #f0f2f3}.user-modal dt{color:#7b8792;font-size:11px}.user-modal dd{min-width:0;margin:0;color:#253346;font-size:12px;font-weight:600;overflow-wrap:anywhere}.user-modal dd a{color:#3b566f;text-decoration:none}.user-modal .user-id{font-size:10px;font-weight:400}.user-modal-done{width:100%;min-height:42px}
@media(max-width:760px){.user-list-heading{align-items:flex-start;flex-direction:column;gap:4px}.users-panel{padding:13px}.users-table-wrap{display:none}.users-card-list{display:grid;gap:10px}.user-card{display:grid;gap:9px;padding:14px;border:1px solid #e7eaed;border-radius:8px;background:#fff}.user-card>header{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding-bottom:10px;border-bottom:1px solid #edf0f2}.user-card-identity{display:flex;align-items:center;gap:10px;min-width:0}.user-avatar{display:grid;place-items:center;width:38px;height:38px;flex:none;border-radius:50%;background:#f4f0e8;color:#80683d;font-size:12px;font-weight:800}.user-card-identity>div{display:grid;gap:4px;min-width:0}.user-card-identity strong{color:#14283f;font-size:13px;overflow-wrap:anywhere}.user-card-identity small{color:#77818c;font-size:10px}.user-card>a{width:max-content;max-width:100%;color:#53687c;font-size:11px;text-decoration:none;overflow-wrap:anywhere}.user-no-phone{color:#87919b;font-size:11px}.user-card-actions{display:flex;flex-wrap:wrap;gap:7px;margin-top:4px;padding-top:10px;border-top:1px solid #edf0f2}.user-card-actions button{min-height:38px;padding:0 10px;border:1px solid #dfe4e8;border-radius:5px;background:#fff;color:#405264;font-size:10px;font-weight:600}.user-card-actions .user-details-button{border-color:#b69a61;background:#f8f5ed;color:#6f5932}.user-modal-backdrop{align-items:end;padding:0}.user-modal{width:100%;max-width:none;max-height:88dvh;padding:20px 17px calc(18px + env(safe-area-inset-bottom));border-radius:14px 14px 0 0}.user-modal dl>div{grid-template-columns:110px minmax(0,1fr)}.pagination{justify-content:center}}
</style>
