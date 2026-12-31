import { createRouter, createWebHistory } from 'vue-router'

import HomeView from '../views/HomeView.vue'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import ForgotPasswordView from '../views/ForgotPasswordView.vue'
import ResetPasswordView from '../views/ResetPasswordView.vue'
import CustomerDashboard from '../views/CustomerDashboard.vue'
import LaundryServicesView from '../views/LaundryServicesView.vue'
import CustomerWorkspaceView from '../views/CustomerWorkspaceView.vue'
import PaymentCallbackView from '../views/PaymentCallbackView.vue'
import GarmentPassportView from '../views/GarmentPassportView.vue'

import AdminLayout from '../layouts/AdminLayout.vue'
import AdminDashboard from '../views/admin/AdminDashboard.vue'
import AdminUsersView from '../views/admin/AdminUsersView.vue'
import AdminLaundryView from '../views/admin/AdminLaundryView.vue'
import AdminModuleView from '../views/admin/AdminModuleView.vue'
import AdminPaymentsView from "../views/admin/AdminPaymentsView.vue";

import { useAuthStore } from '../stores/auth.store'

const adminChildren = [
  { path: "", redirect: { name: 'admin-dashboard' } },
  { path: "dashboard", name: 'admin-dashboard', component: AdminDashboard },
  { path: "users", component: AdminUsersView },
  { path: "laundry", component: AdminLaundryView },
  { path: "payments", component: AdminPaymentsView },
  {
    path: ":module(branches|cleaning|bookings|laundry-orders|products|product-orders|payments|deliveries|settings)",
    component: AdminModuleView,
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },

    { path: '/login', name: 'login', component: LoginView, meta: { guestOnly: true } },
    { path: '/register', name: 'register', component: RegisterView, meta: { guestOnly: true } },
    { path: '/forgot-password', name: 'forgot-password', component: ForgotPasswordView, meta: { guestOnly: true } },
    { path: '/reset-password', name: 'reset-password', component: ResetPasswordView, meta: { guestOnly: true } },
    { path: '/passport/:token', name: 'garment-passport', component: GarmentPassportView },

    {
      path: '/customer/dashboard',
      name: 'customer-dashboard',
      component: CustomerDashboard,
      meta: { requiresAuth: true, role: 'CUSTOMER' }
    },
    {
      path: '/customer/laundry',
      name: 'customer-laundry',
      component: LaundryServicesView,
      meta: { requiresAuth: true, role: 'CUSTOMER' }
    },
    {
      path: '/customer/laundry/:packageId',
      name: 'customer-laundry-details',
      component: LaundryServicesView,
      meta: { requiresAuth: true, role: 'CUSTOMER' }
    },
    {
      path: '/customer/laundry/:packageId/book',
      name: 'customer-laundry-booking',
      component: LaundryServicesView,
      meta: { requiresAuth: true, role: 'CUSTOMER' }
    },
    { path: '/customer/:section(cleaning|shop|cart|orders|addresses|notifications|profile)', name: 'customer-workspace', component: CustomerWorkspaceView, meta: { requiresAuth: true, role: 'CUSTOMER' } },
    { path: '/payment/callback', name: 'payment-callback', component: PaymentCallbackView, meta: { requiresAuth: true, role: 'CUSTOMER' } },

    {
      path: '/admin',
      component: AdminLayout,
      meta: { requiresAuth: true, roles: ['ADMIN'] },
      children: adminChildren
    },

    {
      path: '/manager/dashboard',
      component: AdminLayout,
      meta: { requiresAuth: true, roles: ['MANAGER'] },
      children: [
        { path: '', redirect: '/manager/overview' },
        { path: 'overview', component: AdminDashboard }
      ]
    },

    { path: '/staff/dashboard', component: AdminModuleView, meta: { requiresAuth: true, roles: ['STAFF'] } },
    { path: '/delivery/dashboard', component: AdminModuleView, meta: { requiresAuth: true, roles: ['DELIVERY_AGENT'] } },

    { path: '/:pathMatch(.*)*', redirect: '/' }
  ],
  scrollBehavior(to) {
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    return { top: 0 }
  }
})

let sessionChecked = false

router.beforeEach(async (to) => {
  const auth = useAuthStore()

  if (auth.isAuthenticated && !sessionChecked) {
    const valid = await auth.restoreSession()
    sessionChecked = true
    if (!valid) return { name: 'login' }
  }

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  const userRole = auth.user?.role

  if (Array.isArray(to.meta.roles) && !to.meta.roles.includes(userRole as string)) {
    return { name: 'home' }
  }

  if (to.meta.role && userRole !== to.meta.role) {
    return { name: 'home' }
  }

  if (to.meta.guestOnly && auth.isAuthenticated) {
    if (userRole === 'CUSTOMER') return { name: 'customer-dashboard' }
    if (userRole === 'ADMIN') return '/admin/dashboard'
    if (userRole === 'MANAGER') return '/manager/dashboard/overview'
    if (userRole === 'STAFF') return '/staff/dashboard'
    if (userRole === 'DELIVERY_AGENT') return '/delivery/dashboard'
  }

  return true
})

export default router
