<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import {
  LayoutDashboard,
  Shirt,
  Sparkles,
  CalendarCheck,
  ShoppingBag,
  ShoppingCart,
  Package,
  MapPin,
  Bell,
  UserRound,
  LogOut,
  Menu,
  X,
  ArrowUpRight,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  RefreshCw,
  WashingMachine,
  House,
  CircleUserRound,
} from 'lucide-vue-next'

import { useAuthStore } from '../stores/auth.store'
import {
  dashboardService,
  type CustomerDashboardData,
} from '../services/dashboard.service'

import { getErrorMessage } from '../services/auth.service'
import { BUSINESS_CONTACT } from '../config/contact'
import CustomerMobileChrome from '../components/CustomerMobileChrome.vue'

import './customer-dashboard.css'

const router = useRouter()
const authStore = useAuthStore()

const loading = ref(true)
const errorMessage = ref('')
const mobileMenuOpen = ref(false)

const dashboard = ref<CustomerDashboardData | null>(null)

const customerName = computed(() => {
  return dashboard.value?.customer.firstName ||
    authStore.user?.firstName ||
    'Customer'
})

const customerInitials = computed(() => {
  const first = dashboard.value?.customer.firstName ||
    authStore.user?.firstName || ''

  const last = dashboard.value?.customer.lastName ||
    authStore.user?.lastName || ''

  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase() || 'C'
})

const statistics = computed(() => dashboard.value?.statistics)

interface NavigationItem {
  name: string
  icon: typeof LayoutDashboard
  route: string
  active?: boolean
}

interface NavigationGroup {
  label: string
  items: NavigationItem[]
}

const navigation: NavigationGroup[] = [
  {
    label: 'Overview',
    items: [
      {
        name: 'Dashboard',
        icon: LayoutDashboard,
        route: '/customer/dashboard',
        active: true,
      },
    ],
  },

  {
    label: 'SERVICES',
    items: [
      {
        name: 'Laundry Services',
        icon: Shirt,
        route: '/customer/laundry',
      },
      {
        name: 'Cleaning Services',
        icon: Sparkles,
        route: '/customer/cleaning',
      },
      {
        name: 'Book a Service',
        icon: CalendarCheck,
        route: '/customer/cleaning',
      },
    ],
  },

  {
    label: 'SHOPPING',
    items: [
      {
        name: 'Marketplace',
        icon: ShoppingBag,
        route: '/customer/shop',
      },
      {
        name: 'Shopping Cart',
        icon: ShoppingCart,
        route: '/customer/cart',
      },
      {
        name: 'My Orders',
        icon: Package,
        route: '/customer/orders',
      },
    ],
  },

  {
    label: 'ACCOUNT',
    items: [
      {
        name: 'My Addresses',
        icon: MapPin,
        route: '/customer/addresses',
      },
      {
        name: 'Notifications',
        icon: Bell,
        route: '/customer/notifications',
      },
      {
        name: 'My Profile',
        icon: UserRound,
        route: '/customer/profile',
      },
    ],
  },
]

async function loadDashboard() {
  loading.value = true
  errorMessage.value = ''

  try {
    dashboard.value =
      await dashboardService.getCustomerDashboard()

  } catch (error) {
    errorMessage.value = getErrorMessage(error)

    if (
      typeof error === 'object' &&
      error !== null &&
      'response' in error
    ) {
      const status = (
        error as {
          response?: {
            status?: number
          }
        }
      ).response?.status

      if (status === 401 || status === 403) {
        authStore.logout()
        router.replace('/login')
      }
    }
  } finally {
    loading.value = false
  }
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat('en-GH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date))
}

function formatTime(date: string) {
  return new Intl.DateTimeFormat('en-GH', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date))
}

function formatCurrency(amount: string | number) {
  return new Intl.NumberFormat('en-GH', {
    style: 'currency',
    currency: 'GHS',
    maximumFractionDigits: 2,
  }).format(Number(amount))
}

function formatStatus(status: string) {
  return status
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function statusClass(status: string) {
  const value = status.toLowerCase()

  if (['completed', 'delivered'].includes(value)) {
    return 'status-success'
  }

  if (['cancelled', 'failed'].includes(value)) {
    return 'status-danger'
  }

  if (['pending'].includes(value)) {
    return 'status-pending'
  }

  return 'status-progress'
}

function activityIcon(type: string) {
  if (type === 'LAUNDRY') return Shirt
  if (type === 'CLEANING') return Sparkles

  return ShoppingBag
}

function closeMenu() {
  mobileMenuOpen.value = false
}

function navigateTo(path: string) {
  closeMenu()
  router.push(path)
}

function logout() {
  authStore.logout()
  router.replace('/login')
}

onMounted(loadDashboard)
</script>

<template>
  <div class="customer-layout">

    <CustomerMobileChrome title="My dashboard" />

    <!-- MOBILE OVERLAY -->

    <div
      v-if="mobileMenuOpen"
      class="sidebar-overlay"
      @click="closeMenu"
    ></div>

    <!-- SIDEBAR -->

    <aside
      class="customer-sidebar"
      :class="{ 'sidebar-open': mobileMenuOpen }"
    >

      <div class="sidebar-brand">

        <div class="dashboard-brand-symbol">
          GAF
        </div>

        <div class="dashboard-brand-details">
          <strong>GAF EXECUTIVE</strong>
          <span>LAUNDRY & CLEANING</span>
        </div>

        <button
          class="sidebar-close"
          aria-label="Close navigation"
          @click="closeMenu"
        >
          <X :size="20" />
        </button>

      </div>

      <div class="sidebar-portal">
        <span class="portal-indicator"></span>
        CUSTOMER PORTAL
      </div>

      <nav class="sidebar-navigation">

        <div
          v-for="group in navigation"
          :key="group.label"
          class="navigation-group"
        >

          <p
            v-if="group.label !== 'Overview'"
            class="navigation-heading"
          >
            {{ group.label }}
          </p>

          <button
            v-for="item in group.items"
            :key="item.name"
            class="navigation-item"
            :class="{
              'navigation-active': item.active,
              'navigation-disabled': !item.active,
            }"
            @click="navigateTo(item.route)"
          >

            <component
              :is="item.icon"
              :size="18"
              :stroke-width="1.8"
            />

            <span>{{ item.name }}</span>

            <span
              v-if="item.name === 'Shopping Cart' && dashboard?.cart.itemCount"
              class="navigation-count"
            >
              {{ dashboard.cart.itemCount }}
            </span>

            <span
              v-if="item.name === 'Notifications' && dashboard?.notifications.unreadCount"
              class="navigation-count"
            >
              {{ dashboard.notifications.unreadCount }}
            </span>

          </button>

        </div>

      </nav>

      <div class="sidebar-bottom">

        <div class="sidebar-help">
          <div class="help-icon">
            <House :size="19" />
          </div>

          <strong>Need assistance?</strong>

          <p>
            Our team is available to help you with your laundry needs.
          </p>

          <a :href="`tel:${BUSINESS_CONTACT.primaryPhoneInternational}`">
            Contact support
            <ArrowUpRight :size="14" />
          </a>
        </div>

        <button
          class="sidebar-logout"
          @click="logout"
        >
          <LogOut :size="18" />
          Sign out
        </button>

        <p class="sidebar-version">
          GAF EXECUTIVE LAUNDRY
          <span>Customer Portal · v1.0</span>
        </p>

      </div>

    </aside>

    <!-- MAIN CONTENT -->

    <main class="customer-main">

      <!-- TOP BAR -->

      <header class="dashboard-topbar">

        <div class="topbar-left">

          <button
            class="mobile-menu-button"
            aria-label="Open navigation"
            @click="mobileMenuOpen = true"
          >
            <Menu :size="22" />
          </button>

          <div>
            <span class="topbar-label">
              CUSTOMER PORTAL
            </span>

            <h2>My Dashboard</h2>
          </div>

        </div>

        <div class="topbar-right">

          <button
            class="topbar-icon-button"
            title="Notifications"
            aria-label="Open notifications"
            @click="navigateTo('/customer/notifications')"
          >
            <Bell :size="19" />

            <span
              v-if="dashboard?.notifications.unreadCount"
              class="notification-indicator"
            ></span>
          </button>

          <div class="topbar-divider"></div>

          <div class="topbar-user">

            <div class="user-avatar">
              {{ customerInitials }}
            </div>

            <div class="topbar-user-details">
              <strong>
                {{ customerName }}
              </strong>

              <span>Customer</span>
            </div>

          </div>

        </div>

      </header>

      <div class="dashboard-content">

        <!-- LOADING -->

        <div
          v-if="loading"
          class="dashboard-loading"
        >
          <RefreshCw class="loading-spinner" :size="27" />

          <p>Loading your dashboard...</p>
        </div>

        <!-- ERROR -->

        <div
          v-else-if="errorMessage"
          class="dashboard-error"
        >
          <AlertCircle :size="25" />

          <h3>Unable to load your dashboard</h3>

          <p>{{ errorMessage }}</p>

          <button
            class="dashboard-retry-button"
            @click="loadDashboard"
          >
            Try again
          </button>
        </div>

        <template v-else-if="dashboard">

          <!-- WELCOME -->

          <section class="welcome-section">

            <div class="welcome-content">

              <span class="welcome-eyebrow">
                YOUR PERSONAL LAUNDRY SPACE
              </span>

              <h1>
                Good day, {{ customerName }}.
              </h1>

              <p>
                Welcome back. Manage your laundry, cleaning bookings
                and shopping activities from one place.
              </p>

              <div class="welcome-actions">

                <button
                  class="welcome-primary-button"
                  @click="navigateTo('/customer/cleaning')"
                >
                  Book a service
                  <ArrowRight :size="16" />
                </button>

                <button
                  class="welcome-secondary-button"
                  @click="navigateTo('/customer/shop')"
                >
                  Explore marketplace
                </button>

              </div>

            </div>

            <div class="welcome-decoration">
              <div class="welcome-decoration-circle">
                <WashingMachine :size="76" :stroke-width="1" />
              </div>

              <span>CARE IN EVERY DETAIL</span>
            </div>

          </section>

          <!-- OVERVIEW HEADING -->

          <section class="dashboard-section">

            <div class="dashboard-section-heading">

              <div>
                <span class="section-eyebrow">
                  YOUR ACCOUNT
                </span>

                <h2>Activity overview</h2>

                <p>
                  A summary of your services and orders.
                </p>
              </div>

              <button
                class="refresh-button"
                @click="loadDashboard"
              >
                <RefreshCw :size="15" />
                Refresh
              </button>

            </div>

            <!-- STATISTICS -->

            <div class="statistics-grid">

              <article class="stat-card">

                <div class="stat-card-top">
                  <div class="stat-icon stat-icon-blue">
                    <Shirt :size="21" />
                  </div>

                  <span class="stat-label">
                    LAUNDRY
                  </span>
                </div>

                <h3>
                  {{ statistics?.activeLaundryOrders ?? 0 }}
                </h3>

                <p>Active laundry orders</p>

                <div class="stat-footer">
                  <span>
                    {{ statistics?.pendingLaundryOrders ?? 0 }}
                    pending
                  </span>

                  <span>View activity</span>
                </div>

              </article>

              <article class="stat-card">

                <div class="stat-card-top">
                  <div class="stat-icon stat-icon-gold">
                    <Sparkles :size="21" />
                  </div>

                  <span class="stat-label">
                    CLEANING
                  </span>
                </div>

                <h3>
                  {{ statistics?.activeCleaningBookings ?? 0 }}
                </h3>

                <p>Active cleaning bookings</p>

                <div class="stat-footer">
                  <span>
                    {{ statistics?.pendingCleaningBookings ?? 0 }}
                    pending
                  </span>

                  <span>Bookings</span>
                </div>

              </article>

              <article class="stat-card">

                <div class="stat-card-top">
                  <div class="stat-icon stat-icon-green">
                    <CheckCircle2 :size="21" />
                  </div>

                  <span class="stat-label">
                    COMPLETED
                  </span>
                </div>

                <h3>
                  {{
                    (statistics?.completedLaundryOrders ?? 0) +
                    (statistics?.completedCleaningBookings ?? 0) +
                    (statistics?.completedProductOrders ?? 0)
                  }}
                </h3>

                <p>Completed activities</p>

                <div class="stat-footer">
                  <span>All services</span>
                  <span>History</span>
                </div>

              </article>

              <article class="stat-card">

                <div class="stat-card-top">
                  <div class="stat-icon stat-icon-orange">
                    <Package :size="21" />
                  </div>

                  <span class="stat-label">
                    ORDERS
                  </span>
                </div>

                <h3>
                  {{ statistics?.totalPendingOrders ?? 0 }}
                </h3>

                <p>Pending orders and bookings</p>

                <div class="stat-footer">
                  <span>
                    {{ statistics?.totalProductOrders ?? 0 }}
                    marketplace orders
                  </span>

                  <span>Overview</span>
                </div>

              </article>

            </div>

          </section>

          <!-- QUICK ACTIONS -->

          <section class="dashboard-section quick-actions-section">

            <div class="dashboard-section-heading">

              <div>
                <span class="section-eyebrow">
                  SERVICES & SHOPPING
                </span>

                <h2>What would you like to do?</h2>

                <p>
                  Access our services and shopping facilities.
                </p>
              </div>

            </div>

            <div class="quick-actions-grid">

              <button
                class="quick-action-card"
                @click="navigateTo('/customer/laundry')"
              >
                <div class="quick-action-icon quick-blue">
                  <Shirt :size="23" />
                </div>

                <div>
                  <h3>Laundry services</h3>

                  <p>
                    Professional washing, ironing and garment care.
                  </p>
                </div>

                <ArrowUpRight :size="19" class="quick-arrow" />

              </button>

              <button
                class="quick-action-card"
                @click="navigateTo('/customer/cleaning')"
              >
                <div class="quick-action-icon quick-gold">
                  <Sparkles :size="23" />
                </div>

                <div>
                  <h3>Cleaning services</h3>

                  <p>
                    Book reliable cleaning for your spaces.
                  </p>
                </div>

                <ArrowUpRight :size="19" class="quick-arrow" />

              </button>

              <button
                class="quick-action-card"
                @click="navigateTo('/customer/shop')"
              >
                <div class="quick-action-icon quick-green">
                  <ShoppingBag :size="23" />
                </div>

                <div>
                  <h3>Marketplace</h3>

                  <p>
                    Browse products available in our store.
                  </p>
                </div>

                <ArrowUpRight :size="19" class="quick-arrow" />

              </button>

            </div>

          </section>

          <!-- RECENT ACTIVITIES + NOTIFICATIONS -->

          <section class="dashboard-bottom-grid">

            <!-- RECENT ACTIVITIES -->

            <div class="dashboard-panel activities-panel">

              <div class="panel-heading">

                <div>
                  <h2>Recent activities</h2>

                  <p>
                    Your latest bookings and orders.
                  </p>
                </div>

                <span class="panel-count">
                  {{ dashboard.recentActivities.length }}
                </span>

              </div>

              <div
                v-if="dashboard.recentActivities.length"
                class="activity-list"
              >

                <div
                  v-for="activity in dashboard.recentActivities"
                  :key="`${activity.type}-${activity.id}`"
                  class="activity-row"
                >

                  <div class="activity-icon">
                    <component
                      :is="activityIcon(activity.type)"
                      :size="19"
                    />
                  </div>

                  <div class="activity-information">

                    <strong>
                      {{ activity.description }}
                    </strong>

                    <span>
                      {{ activity.reference }}
                    </span>

                    <small>
                      {{ formatDate(activity.createdAt) }}
                      ·
                      {{ formatTime(activity.createdAt) }}
                    </small>

                  </div>

                  <div class="activity-right">

                    <strong>
                      {{ formatCurrency(activity.amount) }}
                    </strong>

                    <span
                      class="activity-status"
                      :class="statusClass(activity.status)"
                    >
                      {{ formatStatus(activity.status) }}
                    </span>

                  </div>

                </div>

              </div>

              <div
                v-else
                class="empty-state"
              >
                <Package :size="29" />

                <h3>No activities yet</h3>

                <p>
                  Your bookings and orders will appear here.
                </p>
              </div>

              <div class="panel-footer">
                <span>
                  Showing your latest activities
                </span>

                <ArrowRight :size="16" />
              </div>

            </div>

            <!-- NOTIFICATIONS -->

            <div class="dashboard-panel notifications-panel">

              <div class="panel-heading">

                <div>
                  <h2>Notifications</h2>

                  <p>
                    Important account updates.
                  </p>
                </div>

                <span class="notification-count">
                  {{ dashboard.notifications.unreadCount }}
                  unread
                </span>

              </div>

              <div
                v-if="dashboard.notifications.recent.length"
                class="notification-list"
              >

                <div
                  v-for="notification in dashboard.notifications.recent"
                  :key="notification.id"
                  class="notification-row"
                >

                  <div class="notification-icon">
                    <Bell :size="17" />
                  </div>

                  <div class="notification-information">

                    <strong>
                      {{ notification.title }}
                    </strong>

                    <p>
                      {{ notification.message }}
                    </p>

                    <small>
                      {{ formatDate(notification.createdAt) }}
                    </small>

                  </div>

                  <span
                    v-if="!notification.isRead"
                    class="unread-dot"
                  ></span>

                </div>

              </div>

              <div
                v-else
                class="empty-state notification-empty"
              >
                <Bell :size="28" />

                <h3>You're all caught up</h3>

                <p>
                  New notifications will appear here.
                </p>
              </div>

            </div>

          </section>

          <!-- ACCOUNT SUMMARY -->

          <section class="account-summary">

            <div class="account-summary-icon">
              <CircleUserRound :size="25" />
            </div>

            <div class="account-summary-information">

              <span>YOUR ACCOUNT</span>

              <h3>
                {{ dashboard.customer.firstName }}
                {{ dashboard.customer.lastName }}
              </h3>

              <p>
                {{ dashboard.customer.email }}
              </p>

            </div>

            <div class="account-summary-details">

              <div>
                <MapPin :size="17" />

                <span>
                  {{ dashboard.addresses.total }}
                  saved addresses
                </span>
              </div>

              <div>
                <ShoppingCart :size="17" />

                <span>
                  {{ dashboard.cart.itemCount }}
                  items in cart
                </span>
              </div>

            </div>

              <button
                class="account-summary-arrow"
                title="Profile"
                aria-label="Open profile"
                @click="navigateTo('/customer/profile')"
            >
              <ChevronRight :size="20" />
            </button>

          </section>

          <!-- FOOTER -->

          <footer class="dashboard-footer">

            <p>
              © {{ new Date().getFullYear() }}
              GAF Executive Laundry.
              All rights reserved.
            </p>

            <span>
              Excellence in every service.
            </span>

          </footer>

        </template>

      </div>

    </main>

  </div>
</template>
