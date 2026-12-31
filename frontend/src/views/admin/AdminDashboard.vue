<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

import {
  Users,
  UserRound,
  UserCog,
  Building2,
  Sparkles,
  Shirt,
  Package,
  ShoppingBag,
  AlertTriangle,
  CreditCard,
  CheckCircle,
  Truck,
  RefreshCw,
} from 'lucide-vue-next'

import api from '../../api/axios'
import {
  dashboardService,
  type AdminDashboardData,
} from '../../services/dashboard.service'

const loading = ref(true)
const refreshing = ref(false)
const error = ref('')

const dashboard = ref<AdminDashboardData | null>(null)

const users = ref<any[]>([])
const packages = ref<any[]>([])

let refreshTimer: ReturnType<typeof setInterval> | undefined

const statistics = computed(() => dashboard.value?.statistics)

const statCards = computed(() => {
  const s = statistics.value

  if (!s) return []

  return [
    { label: 'Total Users', value: s.totalUsers, icon: Users },
    { label: 'Customers', value: s.totalCustomers, icon: UserRound },
    { label: 'Staff Members', value: s.totalStaff, icon: UserCog },
    { label: 'Active Branches', value: s.activeBranches, icon: Building2 },

    { label: 'Cleaning Bookings', value: s.totalCleaningBookings, icon: Sparkles },
    { label: 'Laundry Orders', value: s.totalLaundryOrders, icon: Shirt },
    { label: 'Products', value: s.totalProducts, icon: Package },
    { label: 'Low Stock Products', value: s.lowStockProducts, icon: AlertTriangle },

    { label: 'Product Orders', value: s.totalProductOrders, icon: ShoppingBag },
    { label: 'Pending Payments', value: s.pendingPayments, icon: CreditCard },
    { label: 'Successful Payments', value: s.successfulPayments, icon: CheckCircle },
    { label: 'Pending Deliveries', value: s.pendingDeliveries, icon: Truck },
  ]
})

async function loadDashboard(isRefresh = false) {
  if (isRefresh) {
    refreshing.value = true
  } else {
    loading.value = true
  }

  error.value = ''

  try {
    const results = await Promise.allSettled([
      dashboardService.getAdminDashboard(),
      api.get('/users?limit=5&page=1'),
      api.get('/laundry/packages'),
    ])

    const dashboardResult = results[0]

    if (dashboardResult.status === 'rejected') {
      throw dashboardResult.reason
    }

    dashboard.value = dashboardResult.value

    const userResult = results[1]

    if (userResult.status === 'fulfilled') {
      users.value = userResult.value.data.data || []
    }

    const packageResult = results[2]

    if (packageResult.status === 'fulfilled') {
      packages.value = packageResult.value.data || []
    }

  } catch (e: any) {
    error.value =
      e.response?.data?.message ||
      'Unable to load admin dashboard information.'
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

onMounted(() => {
  loadDashboard()

  refreshTimer = setInterval(() => {
    loadDashboard(true)
  }, 60000)
})

onUnmounted(() => {
  if (refreshTimer) clearInterval(refreshTimer)
})
</script>

<template>
  <section>

    <div class="admin-page-heading">
      <div>
        <span class="eyebrow">BUSINESS OVERVIEW</span>

        <h1>Dashboard</h1>

        <p>
          Welcome to your GAF Executive Laundry management portal.
        </p>
      </div>

      <button
        class="admin-button secondary"
        :disabled="refreshing"
        @click="loadDashboard(true)"
      >
        <RefreshCw :size="16" :class="{ spinning: refreshing }" />
        {{ refreshing ? 'Refreshing...' : 'Refresh' }}
      </button>
    </div>

    <div v-if="error" class="admin-alert error">
      {{ error }}
    </div>

    <div v-if="loading && !dashboard" class="admin-loading">
      <RefreshCw :size="22" class="spinning" />
      <span>Loading business statistics...</span>
    </div>

    <template v-else-if="dashboard">

      <div class="section-heading">
        <h2>Business Statistics</h2>
        <span>Live database overview</span>
      </div>

      <div class="admin-stat-grid">

        <article
          v-for="stat in statCards"
          :key="stat.label"
          class="admin-stat-card"
        >
          <div class="stat-icon">
            <component :is="stat.icon" :size="21" />
          </div>

          <div>
            <span>{{ stat.label }}</span>
            <strong>{{ stat.value.toLocaleString() }}</strong>
          </div>
        </article>

      </div>

      <div class="dashboard-columns">

        <div class="admin-panel">
          <div class="panel-heading">
            <div>
              <h2>Operations Overview</h2>
              <p>Cleaning and laundry performance</p>
            </div>
          </div>

          <div class="operation-item">
            <div>
              <span>Active Cleaning Bookings</span>
              <strong>{{ statistics?.activeCleaningBookings }}</strong>
            </div>
            <Sparkles :size="19" />
          </div>

          <div class="operation-item">
            <div>
              <span>Completed Cleaning Bookings</span>
              <strong>{{ statistics?.completedCleaningBookings }}</strong>
            </div>
            <CheckCircle :size="19" />
          </div>

          <div class="operation-item">
            <div>
              <span>Active Laundry Orders</span>
              <strong>{{ statistics?.activeLaundryOrders }}</strong>
            </div>
            <Shirt :size="19" />
          </div>

          <div class="operation-item">
            <div>
              <span>Completed Laundry Orders</span>
              <strong>{{ statistics?.completedLaundryOrders }}</strong>
            </div>
            <CheckCircle :size="19" />
          </div>
        </div>

        <div class="admin-panel">
          <div class="panel-heading">
            <div>
              <h2>Financial & Delivery Overview</h2>
              <p>Payment and fulfilment monitoring</p>
            </div>
          </div>

          <div class="operation-item">
            <div>
              <span>Pending Payments</span>
              <strong>{{ statistics?.pendingPayments }}</strong>
            </div>
            <CreditCard :size="19" />
          </div>

          <div class="operation-item">
            <div>
              <span>Successful Payments</span>
              <strong>{{ statistics?.successfulPayments }}</strong>
            </div>
            <CheckCircle :size="19" />
          </div>

          <div class="operation-item">
            <div>
              <span>Pending Deliveries</span>
              <strong>{{ statistics?.pendingDeliveries }}</strong>
            </div>
            <Truck :size="19" />
          </div>

          <div class="operation-item">
            <div>
              <span>Low Stock Threshold</span>
              <strong>{{ dashboard.inventory.lowStockThreshold }}</strong>
            </div>
            <AlertTriangle :size="19" />
          </div>
        </div>

      </div>

    </template>

    <div class="admin-panel">
      <div class="panel-heading">
        <div>
          <h2>Recent Registered Users</h2>
          <p>Latest customer and staff accounts</p>
        </div>

        <RouterLink to="/admin/users">
          View all
        </RouterLink>
      </div>

      <div v-if="loading" class="admin-empty">
        Loading users...
      </div>

      <div v-else-if="!users.length" class="admin-empty">
        No users found.
      </div>

      <div v-else class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="user in users" :key="user.id">
              <td>{{ user.firstName }} {{ user.lastName }}</td>
              <td>{{ user.email }}</td>
              <td>{{ user.role }}</td>

              <td>
                <span
                  :class="user.isActive ? 'status-active' : 'status-inactive'"
                >
                  {{ user.isActive ? 'Active' : 'Inactive' }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="admin-panel">

      <div class="panel-heading">
        <div>
          <h2>Laundry Packages</h2>
          <p>Currently available packages</p>
        </div>

        <RouterLink to="/admin/laundry">
          Manage packages
        </RouterLink>
      </div>

      <div v-if="packages.length" class="package-grid">

        <div
          v-for="item in packages.slice(0, 4)"
          :key="item.id"
          class="package-card"
        >
          <strong>{{ item.name }}</strong>
          <span>{{ item.category }}</span>
          <b>GH₵ {{ Number(item.price).toFixed(2) }}</b>
        </div>

      </div>

      <div v-else class="admin-empty">
        No active packages available.
      </div>

    </div>

  </section>
</template>

<style scoped>
.admin-page-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 28px;
  gap: 15px;
}

.eyebrow {
  font-size: 10px;
  letter-spacing: 1.5px;
  color: #b69a61;
  font-weight: 700;
}

h1 {
  font-size: 30px;
  color: #14283f;
  margin: 8px 0;
}

.admin-page-heading p,
.panel-heading p {
  font-size: 13px;
  color: #77818c;
}

.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.section-heading h2 {
  font-size: 17px;
  color: #14283f;
}

.section-heading span {
  font-size: 11px;
  color: #77818c;
}

.admin-stat-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 25px;
}

.admin-stat-card {
  background: white;
  border: 1px solid #e9ecef;
  padding: 20px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.stat-icon {
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  background: #f4f0e8;
  color: #9a7e4d;
  border-radius: 8px;
  display: grid;
  place-items: center;
}

.admin-stat-card span,
.admin-stat-card strong {
  display: block;
}

.admin-stat-card span {
  font-size: 11px;
  color: #77818c;
}

.admin-stat-card strong {
  font-size: 25px;
  color: #14283f;
  margin-top: 5px;
}

.dashboard-columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.admin-panel {
  background: white;
  border: 1px solid #e9ecef;
  border-radius: 9px;
  padding: 22px;
  margin-bottom: 22px;
  min-width: 0;
}

.panel-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.panel-heading h2 {
  font-size: 16px;
  color: #14283f;
  margin-bottom: 5px;
}

.panel-heading a {
  font-size: 12px;
  color: #9a7e4d;
  text-decoration: none;
}

.operation-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 0;
  border-bottom: 1px solid #edf0f2;
  color: #9a7e4d;
}

.operation-item:last-child {
  border-bottom: 0;
}

.operation-item span,
.operation-item strong {
  display: block;
}

.operation-item span {
  font-size: 12px;
  color: #77818c;
}

.operation-item strong {
  font-size: 20px;
  color: #14283f;
  margin-top: 5px;
}

.admin-table-wrap {
  overflow-x: auto;
}

.admin-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 12px;
  min-width: 500px;
}

.admin-table th {
  color: #77818c;
  background: #f8f9fa;
  font-weight: 600;
}

.admin-table td,
.admin-table th {
  padding: 14px;
  border-bottom: 1px solid #edf0f2;
}

.status-active,
.status-inactive {
  padding: 5px 9px;
  border-radius: 20px;
  font-size: 10px;
}

.status-active {
  background: #e6f5ed;
  color: #258052;
}

.status-inactive {
  background: #fcebea;
  color: #b84a43;
}

.admin-empty,
.admin-loading {
  padding: 25px;
  text-align: center;
  color: #77818c;
  font-size: 13px;
}

.admin-loading {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
}

.package-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.package-card {
  padding: 16px;
  border: 1px solid #e9ecef;
  border-radius: 7px;
}

.package-card strong,
.package-card span,
.package-card b {
  display: block;
}

.package-card strong {
  font-size: 13px;
}

.package-card span {
  font-size: 10px;
  color: #77818c;
  margin: 8px 0;
}

.package-card b {
  font-size: 15px;
  color: #9a7e4d;
}

.admin-button {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 15px;
  border-radius: 5px;
  cursor: pointer;
}

.admin-button:disabled {
  opacity: .6;
  cursor: not-allowed;
}

.secondary {
  background: white;
  border: 1px solid #ddd;
  color: #14283f;
}

.admin-alert {
  padding: 12px;
  background: #fff0ef;
  color: #a53d37;
  margin-bottom: 18px;
  border-radius: 5px;
  font-size: 13px;
}

.spinning {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media(max-width:1100px) {
  .admin-stat-grid {
    grid-template-columns: repeat(3, 1fr);
  }

  .package-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media(max-width:850px) {
  .dashboard-columns {
    grid-template-columns: 1fr;
  }
}

@media(max-width:650px) {
  .admin-stat-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .admin-page-heading {
    align-items: flex-start;
    flex-direction: column;
  }
}

@media(max-width:420px) {
  .admin-stat-grid,
  .package-grid {
    grid-template-columns: 1fr;
  }
}
</style>
