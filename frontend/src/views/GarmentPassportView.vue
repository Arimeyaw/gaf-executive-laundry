<script setup lang="ts">
import QRCode from 'qrcode'
import { computed, onMounted, ref, watch } from 'vue'
import { ArrowLeft, Check, Clock3, Download, MapPin, PackageCheck, Share2, Shirt } from 'lucide-vue-next'
import { useRoute, RouterLink } from 'vue-router'
import { garmentPassportService, type GarmentPassport } from '../services/garment-passport.service'
import { getErrorMessage } from '../services/auth.service'

const route = useRoute()
const passport = ref<GarmentPassport | null>(null)
const qrSource = ref('')
const loading = ref(true)
const error = ref('')
const shareNotice = ref('')
const token = computed(() => String(route.params.token || ''))
const statusLabel = computed(() => (passport.value?.status || '').replaceAll('_', ' '))

async function loadPassport() {
  loading.value = true
  error.value = ''
  passport.value = null
  qrSource.value = ''
  try {
    passport.value = await garmentPassportService.get(token.value)
    qrSource.value = await QRCode.toDataURL(window.location.href, {
      width: 256,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#14283f', light: '#ffffff' },
    })
  } catch (cause) {
    error.value = getErrorMessage(cause)
  } finally {
    loading.value = false
  }
}

async function sharePassport() {
  const url = window.location.href
  try {
    if (navigator.share) await navigator.share({ title: `GAF care passport ${passport.value?.orderNumber}`, url })
    else {
      await navigator.clipboard.writeText(url)
      shareNotice.value = 'Passport link copied.'
      window.setTimeout(() => { shareNotice.value = '' }, 2200)
    }
  } catch { /* A dismissed share sheet needs no error state. */ }
}

function date(value: string | null) {
  if (!value) return 'To be arranged'
  return new Date(value).toLocaleString('en-GH', { dateStyle: 'medium', timeStyle: 'short' })
}

watch(token, () => { void loadPassport() })
onMounted(loadPassport)
</script>

<template>
  <main class="passport-page">
    <header class="passport-header">
      <div class="passport-brand"><span>GAF</span><b>GARMENT CARE<small>CARE PASSPORT</small></b></div>
      <RouterLink to="/login" class="passport-signin">Customer sign in <ArrowLeft :size="15" /></RouterLink>
    </header>

    <div v-if="loading" class="passport-state"><span class="passport-spinner"></span><p>Loading garment passport…</p></div>
    <section v-else-if="error || !passport" class="passport-state passport-state-error">
      <PackageCheck :size="34"/><h1>Passport unavailable</h1><p>{{ error || 'This garment passport could not be found.' }}</p><RouterLink to="/" class="passport-primary">Back to GAF</RouterLink>
    </section>

    <template v-else>
      <section class="passport-hero">
        <div><span class="passport-eyebrow">YOUR GARMENT CARE PASSPORT</span><h1>Every item, cared for.</h1><p>A clear record of your GAF laundry order, care notes and progress.</p></div>
        <div class="passport-status"><span>Current status</span><strong>{{ statusLabel }}</strong><small>Order {{ passport.orderNumber }}</small></div>
      </section>

      <div class="passport-grid">
        <section class="passport-panel passport-timeline-panel">
          <div class="passport-panel-heading"><div><span class="passport-eyebrow">CARE JOURNEY</span><h2>Order progress</h2></div><span class="passport-live"><i></i> Live record</span></div>
          <ol class="passport-timeline">
            <li v-for="(update, index) in passport.updates" :key="`${update.createdAt}-${index}`" :class="{ current: index === passport.updates.length - 1 }">
              <span class="passport-timeline-mark"><Check v-if="index < passport.updates.length - 1" :size="14"/><span v-else></span></span>
              <div><b>{{ update.status.replaceAll('_', ' ') }}</b><p>{{ update.note || 'Your order progress was updated.' }}</p><time>{{ date(update.createdAt) }}</time></div>
            </li>
          </ol>
          <div class="passport-dates"><div><Clock3 :size="17"/><span>Pickup<small>{{ date(passport.pickupDate) }}</small></span></div><div><PackageCheck :size="17"/><span>Delivery<small>{{ date(passport.deliveryDate) }}</small></span></div></div>
        </section>

        <aside class="passport-side">
          <section class="passport-panel passport-qr-panel"><span class="passport-eyebrow">SCAN TO CHECK AGAIN</span><h2>Keep this with your laundry.</h2><p>Print or save this code with your garment bag to reopen the care record.</p><img v-if="qrSource" class="passport-qr" :src="qrSource" :alt="`QR code for ${passport.orderNumber} garment care passport`"/><a v-if="qrSource" class="passport-download" :href="qrSource" :download="`${passport.orderNumber}-care-passport.png`"><Download :size="15"/> Download QR code</a><button class="passport-share" @click="sharePassport"><Share2 :size="15"/> Share passport</button><small v-if="shareNotice" class="passport-share-notice">{{ shareNotice }}</small></section>
          <section class="passport-panel passport-items-panel"><span class="passport-eyebrow">GARMENTS IN THIS ORDER</span><article v-for="item in passport.items" :key="`${item.name}-${item.category}`" class="passport-item"><span><Shirt :size="17"/></span><div><b>{{ item.name }}</b><small>{{ item.category.replaceAll('_', ' ') }}</small></div><strong>×{{ item.quantity }}</strong></article><div class="passport-branch"><MapPin :size="16"/><span>{{ passport.branch.name }}<small>{{ passport.branch.city }}</small></span></div></section>
        </aside>
      </div>

      <section v-if="passport.careNotes" class="passport-care-notes"><span class="passport-eyebrow">CUSTOM CARE NOTES</span><p>{{ passport.careNotes }}</p><small>These instructions were provided with this order.</small></section>
      <footer class="passport-footer"><span>GAF Executive Laundry · Care with attention.</span><button @click="sharePassport"><Share2 :size="15"/> Share this record</button></footer>
    </template>
  </main>
</template>

<style scoped>
.passport-page{min-height:100vh;padding:0 clamp(16px,4vw,56px) 36px;background:#f5f6f7;color:#263547}.passport-header{position:sticky;top:0;z-index:30;height:74px;background:#f5f6f7;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e5e9ed}.passport-brand{display:flex;align-items:center;gap:10px;color:#14283f}.passport-brand>span{display:grid;place-items:center;width:42px;height:40px;background:#b69a61;color:white;font-weight:800}.passport-brand b{font-size:11px;letter-spacing:.8px}.passport-brand small{display:block;margin-top:4px;color:#89939d;font-size:8px;letter-spacing:1.2px}.passport-signin{display:flex;align-items:center;gap:7px;color:#536170;font-size:12px}.passport-hero{display:flex;align-items:end;justify-content:space-between;gap:20px;width:min(1080px,100%);margin:45px auto 24px}.passport-eyebrow{color:#9b8250;font-size:9px;font-weight:800;letter-spacing:1.5px}.passport-hero h1{margin:9px 0;color:#14283f;font:500 clamp(28px,4vw,42px) 'Playfair Display',Georgia,serif}.passport-hero p{color:#77818c;font-size:13px}.passport-status{min-width:200px;padding:15px 18px;border:1px solid #e4e8eb;border-radius:10px;background:#fff}.passport-status span,.passport-status small{display:block;color:#7b8792;font-size:10px}.passport-status strong{display:block;margin:7px 0;color:#14283f;font-size:14px}.passport-grid{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(280px,.8fr);gap:18px;width:min(1080px,100%);margin:auto}.passport-panel,.passport-care-notes{padding:22px;border:1px solid #e5e9ed;border-radius:12px;background:white;box-shadow:0 9px 26px rgba(20,40,63,.035)}.passport-panel-heading{display:flex;align-items:center;justify-content:space-between;gap:12px}.passport-panel h2,.passport-qr-panel h2{margin:6px 0 0;color:#14283f;font-size:19px}.passport-live{display:flex;align-items:center;gap:7px;color:#587c68;font-size:10px}.passport-live i{width:7px;height:7px;border-radius:50%;background:#5aa578}.passport-timeline{position:relative;display:grid;gap:0;margin:25px 0 5px;padding:0;list-style:none}.passport-timeline:before{position:absolute;top:16px;bottom:20px;left:11px;width:1px;background:#e4e8e9;content:''}.passport-timeline li{position:relative;display:grid;grid-template-columns:24px minmax(0,1fr);gap:12px;padding-bottom:22px}.passport-timeline li:last-child{padding-bottom:0}.passport-timeline-mark{z-index:1;display:grid;place-items:center;width:23px;height:23px;border:1px solid #dce2e6;border-radius:50%;background:white;color:#799184}.passport-timeline li.current .passport-timeline-mark{border-color:#b69a61;background:#f8f4ea}.passport-timeline-mark>span{width:7px;height:7px;border-radius:50%;background:#b69a61}.passport-timeline b{color:#26384b;font-size:12px}.passport-timeline p{margin:5px 0;color:#687684;font-size:12px;line-height:1.5}.passport-timeline time{color:#929ba4;font-size:10px}.passport-dates{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:22px;padding-top:18px;border-top:1px solid #edf0f2}.passport-dates>div,.passport-branch{display:flex;align-items:flex-start;gap:9px;color:#967e4e}.passport-dates span,.passport-branch span{color:#536170;font-size:11px}.passport-dates small,.passport-branch small{display:block;margin-top:4px;color:#8a949e;font-size:10px}.passport-side{display:grid;align-content:start;gap:18px}.passport-qr-panel{text-align:center}.passport-qr-panel>p{margin:9px 0 12px;color:#788490;font-size:11px;line-height:1.6}.passport-qr{width:190px;height:190px;margin:0 auto 10px;object-fit:contain}.passport-download,.passport-share{min-height:39px;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:0 12px;border:1px solid #dfe4e8;border-radius:6px;background:#fff;color:#25384b;font:600 10px 'DM Sans',sans-serif;cursor:pointer}.passport-share{margin-left:5px;border-color:#14283f;background:#14283f;color:#fff}.passport-share-notice{display:block;margin-top:8px;color:#417457;font-size:10px}.passport-items-panel{display:grid;gap:13px}.passport-item{display:flex;align-items:center;gap:10px;padding-top:12px;border-top:1px solid #eff1f3}.passport-item>span{display:grid;place-items:center;width:34px;height:34px;flex:none;border-radius:7px;background:#f5f2e9;color:#9b8250}.passport-item div{min-width:0;flex:1}.passport-item b,.passport-item small{display:block}.passport-item b{color:#27394b;font-size:11px}.passport-item small{margin-top:4px;color:#87919c;font-size:9px}.passport-item>strong{color:#14283f;font-size:12px}.passport-branch{margin-top:6px;padding-top:13px;border-top:1px solid #eff1f3}.passport-care-notes{width:min(1080px,100%);margin:18px auto 0}.passport-care-notes p{margin:9px 0;color:#33465a;font-size:13px;line-height:1.65;white-space:pre-wrap}.passport-care-notes small{color:#89939d;font-size:10px}.passport-footer{display:flex;align-items:center;justify-content:space-between;gap:14px;width:min(1080px,100%);margin:23px auto 0;color:#89939d;font-size:10px}.passport-footer button{display:inline-flex;align-items:center;gap:7px;padding:8px 0;border:0;background:transparent;color:#536170;font:600 10px 'DM Sans',sans-serif}.passport-state{min-height:65vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;color:#7b8792}.passport-state h1{color:#14283f;font:500 28px 'Playfair Display',Georgia,serif}.passport-state p{max-width:420px;font-size:12px;line-height:1.6}.passport-state-error>svg{color:#9b8250}.passport-primary{padding:11px 16px;border-radius:6px;background:#14283f;color:#fff;font-size:11px}.passport-spinner{width:24px;height:24px;border:2px solid #e4e8eb;border-top-color:#b69a61;border-radius:50%;animation:passport-spin .8s linear infinite}@keyframes passport-spin{to{transform:rotate(360deg)}}
@media(max-width:760px){.passport-hero{align-items:stretch;flex-direction:column;margin-top:30px}.passport-status{min-width:0}.passport-grid{grid-template-columns:1fr}.passport-panel,.passport-care-notes{padding:17px}.passport-footer{align-items:flex-start;flex-direction:column}.passport-signin{font-size:10px}}
@media(max-width:400px){.passport-dates{grid-template-columns:1fr}.passport-qr{width:170px;height:170px}.passport-download,.passport-share{width:100%;margin:4px 0 0}.passport-header{height:64px;top:0}}
</style>
