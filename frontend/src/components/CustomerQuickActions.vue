<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowUpRight, MessageCircle, PackageCheck, Plus, Shirt, ShoppingBag, Sparkles } from 'lucide-vue-next'
import { BUSINESS_CONTACT } from '../config/contact'

const open = ref(false)
const actionMenu = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)

function closeMenu(restoreFocus = false) {
  open.value = false
  if (restoreFocus) nextTick(() => trigger.value?.focus())
}

async function toggleMenu(event: MouseEvent) {
  open.value = !open.value
  if (open.value && event.detail === 0) {
    await nextTick()
    actionMenu.value?.querySelector<HTMLElement>('a')?.focus()
  }
}

function onDocumentPointerDown(event: PointerEvent) {
  if (open.value && event.target instanceof Node && !actionMenu.value?.contains(event.target) && !trigger.value?.contains(event.target)) {
    closeMenu()
  }
}

function onDocumentKeydown(event: KeyboardEvent) {
  if (open.value && event.key === 'Escape') {
    event.preventDefault()
    closeMenu(true)
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown)
  document.addEventListener('keydown', onDocumentKeydown)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown)
  document.removeEventListener('keydown', onDocumentKeydown)
})
</script>

<template>
  <div class="customer-quick-actions">
    <Transition name="quick-actions">
      <section v-if="open" id="customer-quick-actions-menu" ref="actionMenu" class="quick-actions-menu" aria-label="Quick actions">
        <p class="quick-actions-heading">QUICK ACTIONS</p>
        <RouterLink to="/customer/laundry" @click="closeMenu()"><span class="quick-action-icon"><Shirt :size="18" /></span><span>Book laundry</span><ArrowUpRight class="quick-action-arrow" :size="15" /></RouterLink>
        <RouterLink to="/customer/cleaning" @click="closeMenu()"><span class="quick-action-icon"><Sparkles :size="18" /></span><span>Book cleaning</span><ArrowUpRight class="quick-action-arrow" :size="15" /></RouterLink>
        <RouterLink to="/customer/shop" @click="closeMenu()"><span class="quick-action-icon"><ShoppingBag :size="18" /></span><span>Browse shop</span><ArrowUpRight class="quick-action-arrow" :size="15" /></RouterLink>
        <RouterLink to="/customer/orders" @click="closeMenu()"><span class="quick-action-icon"><PackageCheck :size="18" /></span><span>Track orders</span><ArrowUpRight class="quick-action-arrow" :size="15" /></RouterLink>
        <a :href="BUSINESS_CONTACT.whatsappLink" target="_blank" rel="noopener noreferrer" @click="closeMenu()"><span class="quick-action-icon"><MessageCircle :size="18" /></span><span>Contact support</span><ArrowUpRight class="quick-action-arrow" :size="15" /></a>
      </section>
    </Transition>

    <button
      ref="trigger"
      class="quick-actions-trigger"
      type="button"
      :aria-expanded="open"
      aria-controls="customer-quick-actions-menu"
      :aria-label="open ? 'Close quick actions' : 'Open quick actions'"
      @click="toggleMenu"
    >
      <Plus :size="25" :stroke-width="2" />
    </button>
  </div>
</template>

<style>
.customer-quick-actions{display:none}
@media(max-width:800px){
  .customer-quick-actions{display:block}
  .quick-actions-trigger{position:fixed;right:16px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:95;display:grid;place-items:center;width:56px;height:56px;padding:0;border:1px solid rgba(182,154,97,.72);border-radius:50%;background:#14283f;color:#fff;box-shadow:0 5px 15px rgba(20,40,63,.22);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .16s ease,background-color .16s ease}
  .quick-actions-trigger:hover{background:#203b57}
  .quick-actions-trigger:active{transform:scale(.96)}
  .quick-actions-trigger svg{transition:transform .18s ease}
  .quick-actions-trigger[aria-expanded="true"] svg{transform:rotate(45deg)}
  .quick-actions-trigger:focus-visible,.quick-actions-menu a:focus-visible{outline:3px solid #b69a61;outline-offset:3px}
  .quick-actions-menu{position:fixed;right:16px;bottom:calc(142px + env(safe-area-inset-bottom));z-index:96;width:min(280px,calc(100vw - 32px));padding:8px 14px 12px;border:1px solid #e4e6e7;border-radius:12px;background:#fff;box-shadow:0 12px 32px rgba(20,40,63,.18);color:#253346}
  .quick-actions-heading{margin:7px 3px 5px;color:#77818c;font-size:9px;font-weight:700;letter-spacing:1.2px}
  .quick-actions-menu a{display:grid;grid-template-columns:34px minmax(0,1fr) 17px;align-items:center;gap:10px;min-height:47px;border-top:1px solid #f0f1f2;color:#253346;text-decoration:none;font-size:13px;font-weight:600}
  .quick-action-icon{display:grid;place-items:center;width:30px;height:30px;background:#f5f3ed;color:#8f7747}
  .quick-action-arrow{color:#929ba4}
  .quick-actions-enter-active,.quick-actions-leave-active{transition:opacity .15s ease,transform .15s ease}
  .quick-actions-enter-from,.quick-actions-leave-to{opacity:0;transform:translateY(7px) scale(.98)}
}
@media(prefers-reduced-motion:reduce){.quick-actions-trigger,.quick-actions-trigger svg,.quick-actions-enter-active,.quick-actions-leave-active{transition:none}}
</style>
