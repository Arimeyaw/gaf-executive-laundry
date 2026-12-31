<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { Construction } from 'lucide-vue-next'

const route = useRoute()

const modules: Record<string, { title: string; description: string; endpoint: string }> = {
  branches: { title:'Branches',description:'Manage business locations and branch information.',endpoint:'Branch management API' },
  cleaning: { title:'Cleaning Services',description:'Manage cleaning service offerings and pricing.',endpoint:'Cleaning services API' },
  bookings: { title:'Cleaning Bookings',description:'Review and manage customer cleaning bookings.',endpoint:'Cleaning bookings API' },
  'laundry-orders': { title:'Laundry Orders',description:'Monitor customer laundry orders and operational progress.',endpoint:'Laundry order management API' },
  products: { title:'Products & Inventory',description:'Manage shop products, categories and inventory.',endpoint:'Products and categories API' },
  'product-orders': { title:'Product Orders',description:'Review customer purchases and product order progress.',endpoint:'Product orders API' },
  payments: { title:'Payments',description:'Monitor transactions and payment statuses.',endpoint:'Payment management API' },
  deliveries: { title:'Deliveries',description:'Manage deliveries and delivery tracking.',endpoint:'Delivery management API' },
  settings: { title:'Settings',description:'Manage business and platform preferences.',endpoint:'Settings API' },
}

const page = computed(() => modules[String(route.params.module)] || {
  title:'Management',description:'Manage GAF Executive Laundry operations.',endpoint:'Backend integration'
})
</script>

<template>
  <section class="module-page">
    <span class="eyebrow">BUSINESS MANAGEMENT</span>
    <h1>{{ page.title }}</h1>
    <p>{{ page.description }}</p>
    <div class="module-card">
      <div class="icon"><Construction :size="25"/></div>
      <h2>Management interface</h2>
      <p>This module is prepared for integration with the corresponding backend API.</p>
      <div class="endpoint">Required integration: {{ page.endpoint }}</div>
      <p class="note">The existing database model is available, but the relevant management endpoints have not yet been supplied. No sample records are being presented as real business data.</p>
    </div>
  </section>
</template>

<style scoped>
.module-page{padding:5px}.eyebrow{font-size:10px;letter-spacing:1.5px;color:#b69a61;font-weight:700}h1{font-size:28px;color:#14283f;margin:9px 0}section>p{font-size:13px;color:#77818c}.module-card{margin-top:25px;background:white;border:1px solid #e9ecef;border-radius:9px;padding:35px;max-width:650px}.icon{width:50px;height:50px;background:#f4f0e8;color:#9a7e4d;display:grid;place-items:center;border-radius:8px;margin-bottom:20px}.module-card h2{font-size:18px;color:#14283f;margin-bottom:10px}.module-card p{font-size:13px;color:#77818c;line-height:1.7}.endpoint{margin:20px 0;padding:12px;background:#f6f7f8;border-radius:5px;font-size:12px;color:#14283f}.note{font-size:11px!important}
</style>
