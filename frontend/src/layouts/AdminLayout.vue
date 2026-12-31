<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import {
  LayoutDashboard, Users, Shirt, ShoppingBag,
  Package, CreditCard, Truck, Settings,
  Menu, X, LogOut, Building2,
  ClipboardList, Sparkles
} from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth.store'
import '../styles/admin-design.css'

const router = useRouter()
const auth = useAuthStore()
const sidebarOpen = ref(false)

const links = [
  { label: 'Overview', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Customers & Users', to: '/admin/users', icon: Users },
  { label: 'Branches', to: '/admin/branches', icon: Building2 },
  { label: 'Cleaning Services', to: '/admin/cleaning', icon: Sparkles },
  { label: 'Cleaning Bookings', to: '/admin/bookings', icon: ClipboardList },
  { label: 'Laundry Packages', to: '/admin/laundry', icon: Shirt },
  { label: 'Laundry Orders', to: '/admin/laundry-orders', icon: Package },
  { label: 'Products', to: '/admin/products', icon: ShoppingBag },
  { label: 'Product Orders', to: '/admin/product-orders', icon: ShoppingBag },
  { label: 'Payments', to: '/admin/payments', icon: CreditCard },
  { label: 'Deliveries', to: '/admin/deliveries', icon: Truck },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
]

async function logout() {
  auth.logout()
  await router.push('/login')
}
</script>

<template>
  <div class="admin-shell">
    <div v-if="sidebarOpen" class="admin-overlay" @click="sidebarOpen = false"></div>

    <aside class="admin-sidebar" :class="{ 'sidebar-open': sidebarOpen }">
      <div class="admin-brand">
        <div class="admin-brand-icon">GAF</div>
        <div>
          <strong>GAF Executive</strong>
          <small>LAUNDRY MANAGEMENT</small>
        </div>
        <button class="sidebar-close" @click="sidebarOpen = false">
          <X :size="19" />
        </button>
      </div>

      <div class="sidebar-caption">MAIN MENU</div>

      <nav class="admin-nav">
        <RouterLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="admin-nav-link"
          @click="sidebarOpen = false"
        >
          <component :is="link.icon" :size="18" />
          <span>{{ link.label }}</span>
        </RouterLink>
      </nav>

      <div class="sidebar-bottom">
        <div class="admin-account">
          <div class="account-avatar">
            {{ auth.user?.firstName?.charAt(0) || 'A' }}
          </div>
          <div class="account-info">
            <strong>{{ auth.user?.firstName || 'Administrator' }}</strong>
            <small>{{ auth.user?.role || 'ADMIN' }}</small>
          </div>
        </div>
        <button class="admin-logout" @click="logout">
          <LogOut :size="17" /> Sign out
        </button>
      </div>
    </aside>

    <main class="admin-main">
      <header class="admin-topbar">
        <button class="mobile-menu" @click="sidebarOpen = true">
          <Menu />
        </button>
        <div>
          <span class="topbar-label">MANAGEMENT PORTAL</span>
          <strong>GAF Executive Laundry</strong>
        </div>
        <div class="topbar-right">
          <span class="admin-role">{{ auth.user?.role }}</span>
        </div>
      </header>

      <div class="admin-content">
        <RouterView />
      </div>
    </main>
  </div>
</template>

<style>
.admin-shell{min-height:100vh;background:#f6f7f8;color:#253346;font-family:'DM Sans',sans-serif}
.admin-sidebar{position:fixed;inset:0 auto 0 0;width:260px;background:#14283f;color:white;display:flex;flex-direction:column;z-index:30}
.admin-brand{height:85px;display:flex;align-items:center;gap:12px;padding:18px;border-bottom:1px solid #ffffff18}
.admin-brand-icon{width:43px;height:43px;display:grid;place-items:center;background:#b69a61;color:white;font-weight:800;border-radius:7px}
.admin-brand strong,.admin-brand small{display:block}
.admin-brand strong{font-size:14px}
.admin-brand small{font-size:9px;letter-spacing:1.2px;color:#b8c2cc;margin-top:4px}
.sidebar-caption{padding:26px 20px 12px;font-size:10px;letter-spacing:1.5px;color:#aab7c5}
.admin-nav{padding:0 12px;overflow-y:auto;flex:1}
.admin-nav-link{display:flex;align-items:center;gap:13px;padding:12px 13px;margin-bottom:4px;border-radius:6px;color:#cbd4dd;text-decoration:none;font-size:13px;transition:.2s}
.admin-nav-link:hover,.admin-nav-link.router-link-active{background:#ffffff17;color:#fff}
.admin-nav-link.router-link-active{border-left:3px solid #b69a61}
.sidebar-bottom{padding:15px;border-top:1px solid #ffffff20}
.admin-account{display:flex;align-items:center;gap:10px;padding:10px}
.account-avatar{width:36px;height:36px;border-radius:50%;background:#b69a61;display:grid;place-items:center;font-weight:700}
.account-info strong,.account-info small{display:block}
.account-info strong{font-size:12px}
.account-info small{font-size:10px;color:#aab7c5;margin-top:3px}
.admin-logout{display:flex;align-items:center;gap:10px;background:none;border:0;color:#d3dbe3;padding:12px;width:100%;cursor:pointer;font:inherit;font-size:12px}
.admin-main{margin-left:260px;min-height:100vh}
.admin-topbar{height:76px;background:white;border-bottom:1px solid #e9ecef;display:flex;align-items:center;justify-content:space-between;padding:0 32px}
.admin-topbar strong,.topbar-label{display:block}
.admin-topbar strong{font-size:14px}
.topbar-label{font-size:9px;letter-spacing:1.4px;color:#77818c;margin-bottom:4px}
.admin-role{background:#f4f0e8;color:#8c7141;padding:8px 12px;border-radius:5px;font-size:10px;font-weight:700}
.admin-content{padding:30px;max-width:1600px;margin:auto}
.mobile-menu,.sidebar-close{display:none}
.admin-overlay{display:none}
@media(max-width:850px){
.admin-sidebar{transform:translateX(-100%);transition:.25s}
.admin-sidebar.sidebar-open{transform:translateX(0)}
.admin-overlay{display:block;position:fixed;inset:0;background:#0008;z-index:25}
.admin-main{margin-left:0}
.mobile-menu{display:block;border:0;background:none;color:#14283f}
.sidebar-close{display:block;margin-left:auto;background:none;border:0;color:white}
.admin-content{padding:20px 15px}
.admin-topbar{padding:0 16px}
}
@media(max-width:620px){
.admin-sidebar{width:min(280px,calc(100vw - 44px))}
.admin-topbar{height:66px;gap:10px}
.admin-topbar>div:nth-child(2){min-width:0;flex:1}
.admin-topbar strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}
.admin-content{padding:18px 12px}
.mobile-menu{width:40px;height:40px;flex:none}
}
</style>
