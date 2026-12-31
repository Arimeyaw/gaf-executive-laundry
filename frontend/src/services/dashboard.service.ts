import api from '../api/axios'

export interface DashboardCustomer {
  id: string
  firstName: string
  lastName: string
  email: string
  phone?: string | null
  role: string
  createdAt: string
}

export interface DashboardStatistics {
  activeLaundryOrders: number
  completedLaundryOrders: number
  pendingLaundryOrders: number

  activeCleaningBookings: number
  completedCleaningBookings: number
  pendingCleaningBookings: number

  totalProductOrders: number
  pendingProductOrders: number
  completedProductOrders: number

  totalActiveActivities: number
  totalPendingOrders: number
}

export interface AdminDashboardStatistics {
  totalUsers: number
  totalCustomers: number
  totalStaff: number
  activeBranches: number

  totalCleaningBookings: number
  activeCleaningBookings: number
  completedCleaningBookings: number

  totalLaundryOrders: number
  activeLaundryOrders: number
  completedLaundryOrders: number

  totalProducts: number
  lowStockProducts: number

  totalProductOrders: number
  activeProductOrders: number
  completedProductOrders: number

  pendingPayments: number
  successfulPayments: number
  pendingDeliveries: number
}

export interface AdminDashboardActivity {
  id: string
  type: string
  status: string
  createdAt: string
  [key: string]: any
}

export interface AdminDashboardData {
  message: string

  statistics: AdminDashboardStatistics

  inventory: {
    lowStockThreshold: number
  }

  recentActivities: AdminDashboardActivity[]
}

export interface DashboardActivity {
  id: string
  reference: string
  type: string
  status: string
  amount: string
  createdAt: string
  description: string
}

export interface DashboardNotification {
  id: string
  title: string
  message: string
  type: string
  isRead: boolean
  createdAt: string
}

export interface CustomerDashboardData {
  message: string
  customer: DashboardCustomer
  statistics: DashboardStatistics

  cart: {
    itemCount: number
  }

  addresses: {
    total: number
  }

  notifications: {
    unreadCount: number
    recent: DashboardNotification[]
  }

  recentActivities: DashboardActivity[]
}

export const dashboardService = {
  async getCustomerDashboard() {
    const response = await api.get<CustomerDashboardData>(
      '/dashboard/customer',
    )

    return response.data
  },

  async getAdminDashboard() {
    const response = await api.get<AdminDashboardData>(
      '/dashboard/admin',
    )

    return response.data
  },
}
