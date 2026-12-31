<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { CheckCircle2, CircleAlert, LoaderCircle } from 'lucide-vue-next'
import { paymentsService } from '../services/payments.service'

const route = useRoute(); const router = useRouter()
const loading = ref(true); const error = ref(''); const status = ref('')
onMounted(async () => {
  const reference = typeof route.query.reference === 'string' ? route.query.reference : ''
  if (!reference) { error.value = 'No payment reference was provided.'; loading.value = false; return }
  try { const result = await paymentsService.verifyCustomerPayment(reference) as { status?: string; payment?: { status?: string } }; status.value = result.payment?.status || result.status || 'PENDING' }
  catch (reason) { error.value = typeof reason === 'object' && reason && 'response' in reason ? String((reason as { response?: { data?: { message?: string } } }).response?.data?.message || 'Payment verification could not be completed.') : 'Payment verification could not be completed.' }
  finally { loading.value = false }
})
</script>
<template><main class="payment-result"><div class="payment-result-card"><LoaderCircle v-if="loading" class="payment-spin" :size="36"/><CircleAlert v-else-if="error || status !== 'SUCCESSFUL'" :size="38"/><CheckCircle2 v-else :size="38"/><h1>{{ loading ? 'Verifying payment' : error ? 'Payment needs attention' : status === 'SUCCESSFUL' ? 'Payment confirmed' : 'Payment not completed' }}</h1><p>{{ loading ? 'We are checking your transaction securely with the payment provider.' : error || (status === 'SUCCESSFUL' ? 'Your payment has been verified. Thank you.' : 'Your order is still saved. You can try payment again from your orders.') }}</p><button @click="router.replace('/customer/orders')">Return to orders</button></div></main></template>
<style scoped>.payment-result{min-height:100vh;display:grid;place-items:center;padding:20px;background:#f6f7f8;color:#253346;font-family:Arial,sans-serif}.payment-result-card{width:min(440px,100%);padding:38px;text-align:center;background:#fff;border:1px solid #e9ecef}.payment-result-card>svg{color:#9b8250}.payment-result-card h1{font-size:23px;color:#14283f}.payment-result-card p{color:#77818c;line-height:1.6;font-size:14px}.payment-result-card button{margin-top:12px;padding:12px 18px;color:#fff;background:#14283f;border:0;cursor:pointer}.payment-spin{animation:spin 1s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}</style>
