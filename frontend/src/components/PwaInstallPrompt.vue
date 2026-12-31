<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { Download, X } from 'lucide-vue-next'

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

const installEvent = ref<InstallPromptEvent | null>(null)
const visible = ref(false)
const installing = ref(false)
const iosHelp = ref(false)

function standalone() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
}
function onBeforeInstall(event: Event) {
  event.preventDefault()
  installEvent.value = event as InstallPromptEvent
  visible.value = !standalone() && sessionStorage.getItem('gaf-install-dismissed') !== '1'
}
function onInstalled() {
  visible.value = false
  installEvent.value = null
}
function dismiss() {
  visible.value = false
  sessionStorage.setItem('gaf-install-dismissed', '1')
}
async function install() {
  if (!installEvent.value) return
  installing.value = true
  try {
    await installEvent.value.prompt()
    const choice = await installEvent.value.userChoice
    if (choice.outcome === 'accepted') visible.value = false
  } finally {
    installEvent.value = null
    installing.value = false
  }
}
onMounted(() => {
  window.addEventListener('beforeinstallprompt', onBeforeInstall)
  window.addEventListener('appinstalled', onInstalled)
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
  iosHelp.value = ios && !standalone() && sessionStorage.getItem('gaf-install-dismissed') !== '1'
  visible.value = iosHelp.value
})
onUnmounted(() => {
  window.removeEventListener('beforeinstallprompt', onBeforeInstall)
  window.removeEventListener('appinstalled', onInstalled)
})
</script>

<template>
  <aside v-if="visible" class="pwa-install" aria-label="Install GAF Laundry">
    <div class="pwa-mark">GAF</div>
    <div class="pwa-copy">
      <strong>Get the GAF Laundry app</strong>
      <small v-if="iosHelp">Tap Share, then “Add to Home Screen”.</small>
      <small v-else>Install it for quick access from your home screen.</small>
    </div>
    <button v-if="installEvent" class="pwa-install-button" :disabled="installing" @click="install"><Download :size="15"/>{{ installing ? 'Opening…' : 'Install' }}</button>
    <button class="pwa-dismiss" aria-label="Dismiss install prompt" @click="dismiss"><X :size="17"/></button>
  </aside>
</template>

<style scoped>
.pwa-install{position:fixed;z-index:1000;right:18px;bottom:18px;display:flex;align-items:center;gap:12px;width:min(390px,calc(100vw - 36px));box-sizing:border-box;padding:13px;background:#fff;border:1px solid #e5e8eb;box-shadow:0 14px 40px #14283f25;color:#14283f}.pwa-mark{display:grid;place-items:center;width:42px;height:42px;flex:none;background:#14283f;color:#d2bb83;font-size:12px;font-weight:800;letter-spacing:1px}.pwa-copy{display:grid;gap:4px;min-width:0;flex:1}.pwa-copy strong{font-size:12px}.pwa-copy small{color:#77818c;font-size:11px;line-height:1.4}.pwa-install-button,.pwa-dismiss{display:inline-flex;align-items:center;justify-content:center;gap:5px;border:0;cursor:pointer}.pwa-install-button{padding:9px 10px;background:#14283f;color:#fff;font-size:11px}.pwa-install-button:disabled{opacity:.65}.pwa-dismiss{align-self:flex-start;padding:4px;background:transparent;color:#77818c}
</style>
