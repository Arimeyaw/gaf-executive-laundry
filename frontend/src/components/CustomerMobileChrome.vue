<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { Bell, House, PackageCheck, Sparkles, UserRound, WashingMachine } from 'lucide-vue-next'
import { customerService } from '../services/customer.service'

defineProps<{ title?: string }>()
const route = useRoute()
const unreadCount = ref<number | null>(null)
let cachedUnreadCount: number | null = null
let unreadCountLoadedAt = 0
let unreadCountRequest: Promise<number> | null = null

const activeTab = computed(() => {
  if (route.path === '/customer/dashboard') return 'home'
  if (route.path.startsWith('/customer/laundry')) return 'laundry'
  if (route.path.startsWith('/customer/cleaning')) return 'cleaning'
  if (route.path.startsWith('/customer/orders')) return 'orders'
  if (route.path.startsWith('/customer/')) return 'account'
  return ''
})

onMounted(async () => {
  if (!window.matchMedia('(max-width: 760px)').matches) return
  if (cachedUnreadCount !== null && Date.now() - unreadCountLoadedAt < 30_000) {
    unreadCount.value = cachedUnreadCount
    return
  }
  try {
    unreadCountRequest ??= customerService.notifications().then((notifications) =>
      Array.isArray(notifications)
        ? notifications.filter((item: { isRead?: boolean }) => !item.isRead).length
        : 0,
    )
    unreadCount.value = await unreadCountRequest
    cachedUnreadCount = unreadCount.value
    unreadCountLoadedAt = Date.now()
  } catch {
    // Navigation remains useful when the notification endpoint is unavailable.
  } finally {
    unreadCountRequest = null
  }
})
</script>

<template>
  <header class="customer-mobile-header">
    <RouterLink class="customer-mobile-brand" to="/customer/dashboard" aria-label="GAF customer home">
      <span class="customer-mobile-mark">GAF</span>
      <span class="customer-mobile-title">{{ title || 'Customer portal' }}</span>
    </RouterLink>
    <RouterLink class="customer-mobile-notifications" to="/customer/notifications" aria-label="Notifications">
      <Bell :size="20" :stroke-width="1.8" />
      <span v-if="unreadCount" class="customer-mobile-badge">{{ unreadCount > 9 ? '9+' : unreadCount }}</span>
      <span v-else-if="unreadCount === null" class="customer-mobile-dot" aria-hidden="true"></span>
    </RouterLink>
  </header>

  <nav class="customer-mobile-nav" aria-label="Customer navigation">
    <RouterLink to="/customer/dashboard" :class="{ active: activeTab === 'home' }" :aria-current="activeTab === 'home' ? 'page' : undefined">
      <House :size="20" :stroke-width="1.8" /><span>Home</span>
    </RouterLink>
    <RouterLink to="/customer/laundry" :class="{ active: activeTab === 'laundry' }" :aria-current="activeTab === 'laundry' ? 'page' : undefined">
      <WashingMachine :size="20" :stroke-width="1.8" /><span>Laundry</span>
    </RouterLink>
    <RouterLink to="/customer/cleaning" :class="{ active: activeTab === 'cleaning' }" :aria-current="activeTab === 'cleaning' ? 'page' : undefined">
      <Sparkles :size="20" :stroke-width="1.8" /><span>Cleaning</span>
    </RouterLink>
    <RouterLink to="/customer/orders" :class="{ active: activeTab === 'orders' }" :aria-current="activeTab === 'orders' ? 'page' : undefined">
      <PackageCheck :size="20" :stroke-width="1.8" /><span>Orders</span>
    </RouterLink>
    <RouterLink to="/customer/profile" :class="{ active: activeTab === 'account' }" :aria-current="activeTab === 'account' ? 'page' : undefined">
      <UserRound :size="20" :stroke-width="1.8" /><span>Account</span>
    </RouterLink>
  </nav>
</template>

<style>
.customer-mobile-header,.customer-mobile-nav{display:none}
@media(max-width:760px){
  .customer-mobile-header{position:sticky;top:0;z-index:80;display:flex;align-items:center;justify-content:space-between;min-height:58px;padding:0 18px;padding-top:env(safe-area-inset-top);background:#fff;border-bottom:1px solid #e9ecef}
  .customer-mobile-brand{display:flex;align-items:center;gap:11px;min-width:0;color:#14283f;text-decoration:none}
  .customer-mobile-mark{display:grid;place-items:center;width:35px;height:35px;background:#14283f;color:#d2bb83;font-size:10px;font-weight:800;letter-spacing:.5px}
  .customer-mobile-title{overflow:hidden;color:#14283f;font-size:14px;font-weight:700;text-overflow:ellipsis;white-space:nowrap}
  .customer-mobile-notifications{position:relative;display:grid;place-items:center;width:42px;height:42px;color:#14283f;text-decoration:none}
  .customer-mobile-badge{position:absolute;top:2px;right:0;display:grid;place-items:center;min-width:17px;height:17px;padding:0 4px;border:2px solid #fff;border-radius:20px;background:#a53d38;color:#fff;font-size:9px;font-weight:700}
  .customer-mobile-dot{position:absolute;top:7px;right:7px;width:7px;height:7px;border:1px solid #fff;border-radius:50%;background:#b69a61}
  .customer-mobile-nav{position:fixed;right:0;bottom:0;left:0;z-index:85;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));padding:7px 6px calc(7px + env(safe-area-inset-bottom));border-top:1px solid #e7e9eb;background:rgba(255,255,255,.98);box-shadow:0 -5px 22px rgba(20,40,63,.07)}
  .customer-mobile-nav a{display:flex;min-width:0;min-height:48px;flex-direction:column;align-items:center;justify-content:center;gap:3px;color:#75808b;text-decoration:none;font-size:9px;font-weight:600;-webkit-tap-highlight-color:transparent}
  .customer-mobile-nav a.active{color:#14283f}
  .customer-mobile-nav a.active svg{color:#9b804f}
}
</style>
