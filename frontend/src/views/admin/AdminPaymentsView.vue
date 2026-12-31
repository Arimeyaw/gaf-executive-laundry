<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  CreditCard,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock3,
  XCircle,
  RotateCcw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Wallet,
} from 'lucide-vue-next'

import { paymentsService } from '../../services/payments.service'
import type { Payment } from '../../services/payments.service'

const payments = ref<Payment[]>([])
const statistics = ref<Record<string, any>>({})

const loading = ref(true)
const updating = ref<string | null>(null)
const error = ref('')
const successMessage = ref('')

const search = ref('')
const statusFilter = ref('')
const methodFilter = ref('')

const page = ref(1)
const limit = 10
const totalPages = ref(1)
const totalRecords = ref(0)

let searchTimer: ReturnType<typeof setTimeout> | undefined

function unwrapPayments(response: any): Payment[] {
  if (Array.isArray(response)) return response
  if (Array.isArray(response?.data)) return response.data
  if (Array.isArray(response?.payments)) return response.payments
  if (Array.isArray(response?.items)) return response.items
  return []
}

function getPagination(response: any) {
  const pagination = response?.pagination ?? response?.meta ?? {}

  totalRecords.value = Number(
    pagination.total ??
    pagination.totalRecords ??
    response?.total ??
    response?.totalRecords ??
    payments.value.length
  )

  totalPages.value = Number(
    pagination.totalPages ??
    response?.totalPages ??
    Math.max(1, Math.ceil(totalRecords.value / limit))
  )
}

async function loadPayments() {
  loading.value = true
  error.value = ''

  try {
    const response = await paymentsService.getPayments({
      page: page.value,
      limit,
      search: search.value.trim() || undefined,
      status: statusFilter.value || undefined,
      method: methodFilter.value || undefined,
    })

    payments.value = unwrapPayments(response)
    getPagination(response)
  } catch (err: any) {
    error.value =
      err.response?.data?.message ||
      'Unable to load payment records. Please try again.'
  } finally {
    loading.value = false
  }
}

async function loadStatistics() {
  try {
    statistics.value = await paymentsService.getStatistics()
  } catch {
    statistics.value = {}
  }
}

async function refresh() {
  await Promise.all([
    loadPayments(),
    loadStatistics(),
  ])
}

function applyFilters() {
  page.value = 1
  loadPayments()
}

function changePage(newPage: number) {
  if (newPage < 1 || newPage > totalPages.value) return

  page.value = newPage
  loadPayments()
}

function money(value: unknown) {
  const amount = Number(value ?? 0)

  return new Intl.NumberFormat('en-GH', {
    style: 'currency',
    currency: 'GHS',
    minimumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0)
}

function date(value?: string | null) {
  if (!value) return '—'

  const parsed = new Date(value)

  if (Number.isNaN(parsed.getTime())) return '—'

  return parsed.toLocaleDateString('en-GH', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function customerName(payment: Payment) {
  const customer = payment.customer ?? payment.user

  if (!customer) return 'Customer'

  const name = `${customer.firstName ?? ''} ${customer.lastName ?? ''}`.trim()

  return name || customer.email || 'Customer'
}

function statusClass(status: string) {
  return `status-${status.toLowerCase()}`
}

function availableStatuses(payment: Payment) {
  if (payment.method === 'PAYSTACK') return []
  switch (payment.status) {
    case 'PENDING':
      return ['SUCCESSFUL', 'FAILED']
    case 'SUCCESSFUL':
      return ['REFUNDED']
    default:
      return []
  }
}

async function updatePaymentStatus(payment: Payment, event: Event) {
  const select = event.target as HTMLSelectElement
  const newStatus = select.value

  if (!newStatus) return

  const confirmed = window.confirm(
    `Are you sure you want to change payment ${payment.reference} to ${newStatus}?`
  )

  if (!confirmed) {
    select.value = ''
    return
  }

  updating.value = payment.id
  error.value = ''
  successMessage.value = ''

  try {
    await paymentsService.updateStatus(payment.id, newStatus)

    successMessage.value = 'Payment status updated successfully.'

    await refresh()
  } catch (err: any) {
    error.value =
      err.response?.data?.message ||
      'Unable to update payment status.'

    select.value = ''
  } finally {
    updating.value = null
  }
}

const successfulCount = computed(() =>
  Number(
    statistics.value.successfulPayments ??
    statistics.value.successful ??
    statistics.value.successfulCount ??
    0
  )
)

const pendingCount = computed(() =>
  Number(
    statistics.value.pendingPayments ??
    statistics.value.pending ??
    statistics.value.pendingCount ??
    0
  )
)

const failedCount = computed(() =>
  Number(
    statistics.value.failedPayments ??
    statistics.value.failed ??
    statistics.value.failedCount ??
    0
  )
)

const totalRevenue = computed(() =>
  money(
    statistics.value.successfulRevenue ??
    statistics.value.totalRevenue ??
    statistics.value.totalSuccessfulAmount ??
    statistics.value.revenue ??
    0
  )
)

const refundedCount = computed(() =>
  Number(
    statistics.value.refundedPayments ??
    statistics.value.refunded ??
    statistics.value.refundedCount ??
    0
  )
)

watch(search, () => {
  clearTimeout(searchTimer)

  searchTimer = setTimeout(() => {
    page.value = 1
    loadPayments()
  }, 400)
})

onMounted(refresh)
</script>

<template>
  <div class="payments-page">

    <div class="payments-heading">
      <div>
        <span class="payments-eyebrow">FINANCIAL MANAGEMENT</span>
        <h1>Payments</h1>
        <p>Monitor transactions, payment methods and payment statuses.</p>
      </div>

      <button class="refresh-button" :disabled="loading" @click="refresh">
        <RefreshCw :size="16" :class="{ spinning: loading }" />
        Refresh
      </button>
    </div>

    <div v-if="error" class="payments-alert error-alert">
      <AlertCircle :size="18" />
      {{ error }}
    </div>

    <div v-if="successMessage" class="payments-alert success-alert">
      <CheckCircle2 :size="18" />
      {{ successMessage }}
    </div>

    <section class="payment-stat-grid">
      <article class="payment-stat-card">
        <div class="payment-stat-icon navy">
          <Wallet :size="21" />
        </div>
        <div>
          <span>Total Revenue</span>
          <h2>{{ totalRevenue }}</h2>
          <small>Successful payments</small>
        </div>
      </article>

      <article class="payment-stat-card">
        <div class="payment-stat-icon green">
          <CheckCircle2 :size="21" />
        </div>
        <div>
          <span>Successful</span>
          <h2>{{ successfulCount }}</h2>
          <small>Completed transactions</small>
        </div>
      </article>

      <article class="payment-stat-card">
        <div class="payment-stat-icon orange">
          <Clock3 :size="21" />
        </div>
        <div>
          <span>Pending</span>
          <h2>{{ pendingCount }}</h2>
          <small>Awaiting confirmation</small>
        </div>
      </article>

      <article class="payment-stat-card">
        <div class="payment-stat-icon red">
          <XCircle :size="21" />
        </div>
        <div>
          <span>Failed</span>
          <h2>{{ failedCount }}</h2>
          <small>Unsuccessful transactions</small>
        </div>
      </article>

      <article class="payment-stat-card">
        <div class="payment-stat-icon purple">
          <RotateCcw :size="21" />
        </div>
        <div>
          <span>Refunded</span>
          <h2>{{ refundedCount }}</h2>
          <small>Refunded transactions</small>
        </div>
      </article>
    </section>

    <section class="payments-table-panel">

      <div class="payments-panel-heading">
        <div>
          <h2>Transaction History</h2>
          <p>View and manage customer payment records.</p>
        </div>

        <span class="record-count">
          {{ totalRecords }} records
        </span>
      </div>

      <div class="payment-filters">
        <div class="payment-search">
          <Search :size="17" />
          <input
            v-model="search"
            type="search"
            placeholder="Search reference or customer..."
          />
        </div>

        <select v-model="statusFilter" @change="applyFilters">
          <option value="">All statuses</option>
          <option value="PENDING">Pending</option>
          <option value="SUCCESSFUL">Successful</option>
          <option value="FAILED">Failed</option>
          <option value="REFUNDED">Refunded</option>
        </select>

        <select v-model="methodFilter" @change="applyFilters">
          <option value="">All payment methods</option>
          <option value="PAYSTACK">Paystack</option>
          <option value="MOBILE_MONEY">Mobile Money</option>
          <option value="CASH">Cash</option>
        </select>
      </div>

      <div v-if="loading" class="payments-loading">
        <RefreshCw class="spinning" :size="24" />
        <span>Loading transactions...</span>
      </div>

      <div v-else-if="payments.length === 0" class="payments-empty">
        <CreditCard :size="35" />
        <h3>No payment records found</h3>
        <p>Payment transactions will appear here when available.</p>
      </div>

      <div v-else class="payments-table-wrap">
        <table class="payments-table">
          <thead>
            <tr>
              <th>TRANSACTION</th>
              <th>CUSTOMER</th>
              <th>AMOUNT</th>
              <th>METHOD</th>
              <th>DATE</th>
              <th>STATUS</th>
              <th>UPDATE</th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="payment in payments" :key="payment.id">
              <td>
                <strong class="payment-reference">
                  {{ payment.reference }}
                </strong>
                <small class="payment-id">{{ payment.id }}</small>
              </td>

              <td>
                <strong>{{ customerName(payment) }}</strong>
                <small class="payment-id">
                  {{ payment.customer?.email ?? payment.user?.email ?? payment.userId }}
                </small>
              </td>

              <td>
                <strong class="payment-amount">
                  {{ money(payment.amount) }}
                </strong>
                <small>{{ payment.currency || 'GHS' }}</small>
              </td>

              <td>
                <span class="method-label">
                  {{ payment.method.replaceAll('_', ' ') }}
                </span>
              </td>

              <td>{{ date(payment.createdAt) }}</td>

              <td>
                <span class="payment-status" :class="statusClass(payment.status)">
                  {{ payment.status }}
                </span>
              </td>

              <td>
                <select
                  v-if="availableStatuses(payment).length"
                  class="status-update-select"
                  :disabled="updating === payment.id"
                  value=""
                  @change="updatePaymentStatus(payment, $event)"
                >
                  <option value="">Change status</option>
                  <option
                    v-for="status in availableStatuses(payment)"
                    :key="status"
                    :value="status"
                  >
                    {{ status }}
                  </option>
                </select>

                <span v-else class="no-action">{{ payment.method === 'PAYSTACK' ? 'Provider managed' : 'No action' }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="payments-pagination">
        <span>
          Page {{ page }} of {{ totalPages }}
        </span>

        <div>
          <button
            :disabled="page <= 1 || loading"
            @click="changePage(page - 1)"
          >
            <ChevronLeft :size="16" />
            Previous
          </button>

          <button
            :disabled="page >= totalPages || loading"
            @click="changePage(page + 1)"
          >
            Next
            <ChevronRight :size="16" />
          </button>
        </div>
      </div>

    </section>

  </div>
</template>

<style scoped>
.payments-page {
  color: #253346;
}

.payments-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 27px;
}

.payments-eyebrow {
  color: #a18755;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.5px;
}

.payments-heading h1 {
  margin: 7px 0;
  font-size: 27px;
  font-weight: 750;
}

.payments-heading p,
.payments-panel-heading p {
  color: #82909e;
  font-size: 13px;
  margin: 0;
}

.refresh-button {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 16px;
  background: #14283f;
  color: white;
  border: 0;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
}

.refresh-button:disabled {
  opacity: .6;
  cursor: wait;
}

.payment-stat-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 25px;
}

.payment-stat-card {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 19px 15px;
  background: white;
  border: 1px solid #e9edf0;
  border-radius: 9px;
  min-width: 0;
}

.payment-stat-icon {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: 8px;
  flex-shrink: 0;
}

.payment-stat-icon.navy { background: #eaf0f7; color: #193c61; }
.payment-stat-icon.green { background: #e9f6ee; color: #21834a; }
.payment-stat-icon.orange { background: #fff4e6; color: #c27b20; }
.payment-stat-icon.red { background: #fcecec; color: #c44d4d; }
.payment-stat-icon.purple { background: #f1ecfa; color: #8059b5; }

.payment-stat-card span {
  display: block;
  color: #7d8995;
  font-size: 11px;
}

.payment-stat-card h2 {
  font-size: 19px;
  margin: 5px 0;
  overflow-wrap: anywhere;
}

.payment-stat-card small {
  color: #9aa4ad;
  font-size: 9px;
}

.payments-table-panel {
  background: white;
  border: 1px solid #e9edf0;
  border-radius: 9px;
  overflow: hidden;
}

.payments-panel-heading {
  padding: 21px 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
}

.payments-panel-heading h2 {
  font-size: 16px;
  margin: 0 0 6px;
}

.record-count {
  background: #f1f4f7;
  padding: 7px 11px;
  border-radius: 5px;
  color: #657484;
  font-size: 11px;
}

.payment-filters {
  display: flex;
  gap: 12px;
  padding: 15px 22px;
  background: #fafbfc;
  border-top: 1px solid #edf0f2;
  border-bottom: 1px solid #edf0f2;
}

.payment-search {
  display: flex;
  align-items: center;
  gap: 9px;
  flex: 1;
  background: white;
  border: 1px solid #dfe5e9;
  border-radius: 5px;
  padding: 0 11px;
  color: #87939e;
}

.payment-search input {
  width: 100%;
  height: 38px;
  border: 0;
  outline: none;
  font-size: 12px;
  color: #253346;
  background: transparent;
}

.payment-filters select,
.status-update-select {
  padding: 10px;
  border: 1px solid #dfe5e9;
  background: white;
  border-radius: 5px;
  color: #536273;
  font-size: 11px;
  outline: none;
}

.payments-table-wrap {
  overflow-x: auto;
}

.payments-table {
  width: 100%;
  border-collapse: collapse;
  white-space: nowrap;
}

.payments-table th {
  padding: 14px 16px;
  text-align: left;
  font-size: 9px;
  letter-spacing: .8px;
  color: #89949e;
  background: #fcfcfd;
  border-bottom: 1px solid #edf0f2;
}

.payments-table td {
  padding: 15px 16px;
  border-bottom: 1px solid #f0f2f4;
  font-size: 11px;
  color: #526171;
}

.payments-table td strong {
  display: block;
  color: #344456;
  font-size: 11px;
}

.payment-reference {
  color: #173c60 !important;
}

.payment-id {
  display: block;
  margin-top: 5px;
  color: #9aa4ad;
  font-size: 9px;
  max-width: 160px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.payment-amount {
  font-size: 12px !important;
}

.payment-status {
  display: inline-block;
  padding: 6px 9px;
  border-radius: 4px;
  font-size: 9px;
  font-weight: 800;
}

.status-successful { background: #e9f6ee; color: #21834a; }
.status-pending { background: #fff4e6; color: #bd791f; }
.status-failed { background: #fcecec; color: #c44d4d; }
.status-refunded { background: #f1ecfa; color: #8059b5; }

.method-label {
  font-weight: 600;
  color: #536273;
}

.no-action {
  color: #a1aab2;
  font-size: 10px;
}

.status-update-select {
  max-width: 125px;
  padding: 8px;
}

.payments-alert {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 13px 15px;
  border-radius: 6px;
  margin-bottom: 17px;
  font-size: 12px;
}

.error-alert {
  background: #fff0f0;
  color: #b43e3e;
}

.success-alert {
  background: #eaf7ef;
  color: #267e48;
}

.payments-loading,
.payments-empty {
  min-height: 190px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: #8a98a5;
  font-size: 12px;
}

.payments-empty h3 {
  margin: 0;
  color: #455566;
  font-size: 14px;
}

.payments-empty p {
  margin: 0;
}

.payments-pagination {
  padding: 17px 22px;
  border-top: 1px solid #edf0f2;
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #82909e;
  font-size: 11px;
}

.payments-pagination div {
  display: flex;
  gap: 8px;
}

.payments-pagination button {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 8px 11px;
  background: white;
  border: 1px solid #dfe5e9;
  border-radius: 5px;
  color: #536273;
  cursor: pointer;
  font-size: 11px;
}

.payments-pagination button:disabled {
  opacity: .4;
  cursor: not-allowed;
}

.spinning {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 1100px) {
  .payment-stat-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 650px) {
  .payments-heading {
    align-items: flex-start;
  }

  .payment-stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .payment-filters {
    flex-direction: column;
  }

  .payment-filters select {
    width: 100%;
  }

  .payments-pagination {
    gap: 12px;
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
