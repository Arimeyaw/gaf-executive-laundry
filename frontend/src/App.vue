<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth.store'
import PwaInstallPrompt from './components/PwaInstallPrompt.vue'

const router = useRouter()
const auth = useAuthStore()
function onAuthExpired() {
  auth.logout()
  void router.replace({ name: 'login', query: { expired: '1' } })
}
onMounted(() => window.addEventListener('gaf:auth-expired', onAuthExpired))
onUnmounted(() => window.removeEventListener('gaf:auth-expired', onAuthExpired))
</script>

<template>
  <RouterView />
  <PwaInstallPrompt />
</template>
