<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { ArrowLeft, ArrowRight, Bell, Check, CircleUserRound, MapPin, Minus, Package, Plus, Search, ShoppingBag, Trash2, WashingMachine } from 'lucide-vue-next'
import { customerService, type Cart, type CleaningService, type CustomerAddress, type ShopProduct } from '../services/customer.service'
import { laundryService, type LaundryBranch } from '../services/laundry.service'
import { getErrorMessage } from '../services/auth.service'
import { paymentsService } from '../services/payments.service'
import { useAuthStore } from '../stores/auth.store'
import { BUSINESS_CONTACT } from '../config/contact'
import CustomerMobileChrome from '../components/CustomerMobileChrome.vue'
import './customer-workspace.css'

const route = useRoute(); const router = useRouter(); const auth = useAuthStore()
const section = computed(() => String(route.params.section || 'shop'))
const title = computed(() => ({ cleaning: 'Cleaning services', shop: 'GAF shop', cart: 'Your shopping cart', orders: 'Your orders', addresses: 'Saved addresses', notifications: 'Notifications', profile: 'Your profile' }[section.value] || 'Customer account'))
const busy = ref(false); const saving = ref(false); const error = ref(''); const notice = ref(''); const query = ref('')
const products = ref<ShopProduct[]>([]); const services = ref<CleaningService[]>([]); const cart = ref<Cart | null>(null); const addresses = ref<CustomerAddress[]>([]); const branches = ref<LaundryBranch[]>([]); const rows = ref<any[]>([])
const selectedServiceIds = ref<string[]>([]); const bookingAt = ref(''); const bookingNotes = ref(''); const selectedBranch = ref(''); const selectedAddress = ref('')
const bookingQuantity = ref(1); const selectedCategory = ref('')
const cartPickupDate = ref(''); const cartNotes = ref('')
const selectedProduct = ref<ShopProduct | null>(null)
const addressForm = ref({ label: 'Home', addressLine: '', city: 'Accra', region: 'Greater Accra', landmark: '' })
const editingAddressId = ref('')
const profile = ref({ firstName: '', lastName: '', email: '', phone: '' })
const passwords = ref({ current: '', next: '', confirm: '' })
const categories = computed(() => [...new Set(products.value.map(p => p.category?.name).filter((name): name is string => Boolean(name)))])
const visibleProducts = computed(() => products.value.filter(p => (!selectedCategory.value || p.category?.name === selectedCategory.value) && `${p.name} ${p.category?.name || ''} ${p.description || ''}`.toLowerCase().includes(query.value.toLowerCase())))
const cartHasProducts = computed(() => Boolean(cart.value?.items.some(item => item.itemType === 'PRODUCT')))
const cartHasLaundry = computed(() => Boolean(cart.value?.items.some(item => item.itemType === 'LAUNDRY')))
const currency = (n: string | number) => new Intl.NumberFormat('en-GH', { style: 'currency', currency: 'GHS' }).format(Number(n))
const message = (e: unknown) => getErrorMessage(e)

async function load(preserveFeedback = false) {
  busy.value = true
  if (!preserveFeedback) { error.value = ''; notice.value = '' }
  try {
    if (section.value === 'shop') {
      const [availableProducts, currentCart] = await Promise.all([customerService.products(), customerService.cart()])
      products.value = availableProducts
      cart.value = currentCart
    }
    if (section.value === 'cart') { cart.value = await customerService.cart(); addresses.value = (await customerService.addresses()).data; branches.value = await laundryService.getBranches(); selectedBranch.value ||= branches.value[0]?.id || ''; selectedAddress.value ||= addresses.value.find(a => a.isDefault)?.id || addresses.value[0]?.id || '' }
    if (section.value === 'cleaning') {
      const results = await Promise.allSettled([
        customerService.cleaningServices(),
        laundryService.getBranches(),
        customerService.cleaningBookings(),
      ])
      const failures: string[] = []
      if (results[0].status === 'fulfilled') services.value = results[0].value
      else failures.push(`Services: ${message(results[0].reason)}`)
      if (results[1].status === 'fulfilled') {
        branches.value = results[1].value
        selectedBranch.value ||= branches.value[0]?.id || ''
      } else failures.push(`Branches: ${message(results[1].reason)}`)
      if (results[2].status === 'fulfilled') rows.value = results[2].value
      else failures.push(`Booking history: ${message(results[2].reason)}`)
      if (failures.length) error.value = failures.join(' ')
    }
    if (section.value === 'orders') rows.value = await customerService.orders()
    if (section.value === 'addresses') addresses.value = (await customerService.addresses()).data
    if (section.value === 'notifications') rows.value = await customerService.notifications()
    if (section.value === 'profile') profile.value = await customerService.profile()
  } catch (e) { error.value = message(e) } finally { busy.value = false }
}
async function run(action: () => Promise<unknown>, success: string) { saving.value = true; error.value = ''; notice.value = ''; try { await action(); notice.value = success; await load(true) } catch (e) { error.value = message(e) } finally { saving.value = false } }
async function changePassword() {
  if (passwords.value.next !== passwords.value.confirm) { error.value = 'New passwords do not match.'; return }
  saving.value = true; error.value = ''
  try {
    await customerService.changePassword(passwords.value.current, passwords.value.next)
    passwords.value.current = ''; passwords.value.next = ''; passwords.value.confirm = ''
    auth.logout()
    await router.replace({ name: 'login', query: { passwordChanged: '1' } })
  } catch (cause) { error.value = message(cause) } finally { saving.value = false }
}
function checkout() { if (!selectedBranch.value) { error.value = 'Choose a branch before checkout.'; return }; if (cartHasProducts.value && !selectedAddress.value) { error.value = 'Save and select a delivery address for shop products.'; return }; void (async () => { saving.value = true; error.value = ''; try { await customerService.checkout({ branchId: selectedBranch.value, addressId: selectedAddress.value || undefined, pickupDate: cartPickupDate.value ? new Date(cartPickupDate.value).toISOString() : undefined, notes: cartNotes.value.trim() || undefined }); await router.push('/customer/orders') } catch (e) { error.value = message(e) } finally { saving.value = false } })() }
async function payOrder(order: { id: string; type: string }) { saving.value = true; error.value = ''; try { const payment = await paymentsService.initializeCustomerPayment(order.type === 'LAUNDRY' ? 'LAUNDRY' : 'PRODUCT', order.id); window.location.assign(payment.checkoutUrl) } catch (e) { error.value = message(e) } finally { saving.value = false } }
function toggleService(serviceId: string) { selectedServiceIds.value = selectedServiceIds.value.includes(serviceId) ? selectedServiceIds.value.filter(id => id !== serviceId) : [...selectedServiceIds.value, serviceId] }
function editAddress(address: CustomerAddress) { editingAddressId.value = address.id; addressForm.value = { label: address.label || '', addressLine: address.addressLine, city: address.city, region: address.region, landmark: address.landmark || '' }; window.scrollTo({ top: 0, behavior: 'smooth' }) }
function clearAddressForm() { editingAddressId.value = ''; addressForm.value = { label: 'Home', addressLine: '', city: 'Accra', region: 'Greater Accra', landmark: '' } }
watch(section, () => load()); onMounted(() => load())
</script>

<template>
  <div class="customer-workspace">
    <CustomerMobileChrome :title="title" />
    <header class="workspace-header"><RouterLink class="workspace-brand" to="/customer/dashboard"><span>GAF</span><b>GAF EXECUTIVE<small>LAUNDRY & CLEANING</small></b></RouterLink><nav><RouterLink to="/customer/dashboard">Dashboard</RouterLink><RouterLink to="/customer/laundry">Laundry</RouterLink><RouterLink to="/customer/cleaning">Cleaning</RouterLink><RouterLink to="/customer/shop">Shop</RouterLink><RouterLink to="/customer/orders">Orders</RouterLink><RouterLink to="/customer/profile">{{ auth.user?.firstName || 'Account' }}</RouterLink></nav></header>
    <main class="workspace-main"><RouterLink class="workspace-back" to="/customer/dashboard"><ArrowLeft :size="15"/> Customer dashboard</RouterLink><div class="workspace-heading"><div><span class="workspace-kicker">CUSTOMER PORTAL</span><h1>{{ title }}</h1><p>Manage your GAF Executive Laundry services and account.</p></div><RouterLink v-if="section !== 'cart'" class="workspace-cart" to="/customer/cart"><ShoppingBag :size="17"/> Cart <b>{{ cart?.itemCount || '' }}</b></RouterLink></div>
      <div v-if="error" class="workspace-alert error" role="alert">{{ error }}</div><div v-if="notice" class="workspace-alert success" role="status"><Check :size="17"/>{{ notice }}</div><div v-if="busy" class="workspace-loading">Loading your information…</div>
      <template v-else>
        <template v-if="section === 'shop'"><div class="shop-filters"><label class="workspace-search"><Search :size="18"/><input v-model="query" placeholder="Search products" aria-label="Search products"></label><select v-model="selectedCategory" aria-label="Filter by category"><option value="">All categories</option><option v-for="category in categories" :key="category" :value="category">{{ category }}</option></select></div><div v-if="visibleProducts.length" class="product-grid"><article v-for="product in visibleProducts" :key="product.id" class="product-card"><button class="product-image product-detail-trigger" :aria-label="`View ${product.name} details`" @click="selectedProduct = product"><img v-if="product.imageUrl" :src="product.imageUrl" :alt="product.name" loading="lazy"/><ShoppingBag v-else :size="35"/></button><div class="product-body"><small>{{ product.category?.name || 'GAF product' }}</small><h2>{{ product.name }}</h2><p>{{ product.description || 'A GAF Executive Laundry product.' }}</p><div class="product-buy"><strong>{{ currency(product.price) }}</strong><button :disabled="saving || product.stock < 1" @click="run(() => customerService.addToCart(product.id), 'Added to your cart.')"><Plus :size="16"/>{{ product.stock ? 'Add' : 'Out of stock' }}</button></div><span class="stock-label">{{ product.stock }} in stock</span></div></article></div><div v-else class="workspace-empty"><ShoppingBag :size="28"/><h2>{{ products.length ? 'No matching products' : 'Shop inventory is not available yet' }}</h2><p>{{ products.length ? 'Try another search or category.' : 'Please contact our team to ask about current products.' }}</p><a v-if="!products.length" class="workspace-primary" :href="BUSINESS_CONTACT.whatsappLink" target="_blank" rel="noopener noreferrer">Contact GAF</a></div></template>

        <template v-else-if="section === 'cart'">
          <div v-if="!cart?.items.length" class="workspace-empty"><ShoppingBag :size="28"/><h2>Your cart is empty</h2><p>Add laundry packages or marketplace products to place an order.</p><div class="empty-cart-actions"><RouterLink class="workspace-primary" to="/customer/laundry">Browse laundry <ArrowRight :size="16"/></RouterLink><RouterLink class="workspace-primary" to="/customer/shop">Browse marketplace <ArrowRight :size="16"/></RouterLink></div></div>
          <div v-else class="cart-layout">
            <section class="cart-list">
              <article v-for="item in cart.items" :key="item.id" class="cart-row">
                <div class="cart-thumb"><img v-if="item.product?.imageUrl" :src="item.product.imageUrl" :alt="item.product.name"/><img v-else-if="item.laundryPackage?.imageUrl" :src="item.laundryPackage.imageUrl" :alt="item.laundryPackage.name"/><WashingMachine v-else-if="item.itemType === 'LAUNDRY'" :size="23"/><ShoppingBag v-else :size="23"/></div>
                <div class="cart-info"><span class="cart-item-type">{{ item.itemType === 'LAUNDRY' ? 'Laundry service' : 'Marketplace product' }}</span><h2>{{ item.product?.name || item.laundryPackage?.name }}</h2><p>{{ currency(item.unitPrice) }}<template v-if="item.product"> · {{ item.product.stock }} available</template></p><div class="quantity-control"><button :aria-label="`Decrease quantity for ${item.product?.name || item.laundryPackage?.name}`" @click="run(() => customerService.updateCart(item.itemType, item.product?.id || item.laundryPackage!.id, item.quantity - 1), 'Cart updated.')"><Minus :size="14"/></button><b>{{ item.quantity }}</b><button :aria-label="`Increase quantity for ${item.product?.name || item.laundryPackage?.name}`" :disabled="item.itemType === 'PRODUCT' && item.quantity >= (item.product?.stock || 0)" @click="run(() => customerService.updateCart(item.itemType, item.product?.id || item.laundryPackage!.id, item.quantity + 1), 'Cart updated.')"><Plus :size="14"/></button></div></div>
                <strong>{{ currency(item.lineTotal) }}</strong><button class="remove-item" aria-label="Remove cart item" @click="run(() => customerService.updateCart(item.itemType, item.product?.id || item.laundryPackage!.id, 0), 'Item removed from cart.')"><Trash2 :size="17"/></button>
              </article>
            </section>
            <aside class="checkout-panel"><h2>Order summary</h2><p><span>{{ cart.itemCount }} items</span><b>{{ currency(cart.subtotal) }}</b></p><label>Branch<select v-model="selectedBranch" required><option value="">Choose branch</option><option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }} · {{ b.city }}</option></select></label>
              <template v-if="cartHasProducts"><label>Delivery address<select v-model="selectedAddress" required><option value="">Choose address</option><option v-for="a in addresses" :key="a.id" :value="a.id">{{ a.label || a.addressLine }} — {{ a.city }}</option></select></label><RouterLink class="add-address-link" to="/customer/addresses"><MapPin :size="15"/> Manage addresses</RouterLink></template>
              <template v-if="cartHasLaundry"><label>Laundry pickup date<input v-model="cartPickupDate" type="datetime-local"/></label><label>Order notes<textarea v-model="cartNotes" rows="3" maxlength="1000" placeholder="Pickup instructions or garment care notes"/></label></template>
              <button class="workspace-primary full" :disabled="saving || !branches.length || (cartHasProducts && !addresses.length)" @click="checkout">{{ saving ? 'Placing order…' : 'Place order' }} <ArrowRight :size="16"/></button><small>Shop items and laundry packages are placed as separate orders. You can pay for each order from Order history.</small>
            </aside>
          </div>
        </template>

        <template v-else-if="section === 'cleaning'"><div class="cleaning-layout"><section class="cleaning-services"><article v-for="service in services" :key="service.id" class="cleaning-card" :class="{ 'cleaning-selected': selectedServiceIds.includes(service.id) }"><div><span class="cleaning-icon"><WashingMachine :size="20"/></span><h2>{{ service.name }}</h2><p>{{ service.description || 'Professional cleaning from the GAF team.' }}</p><strong>{{ currency(service.price) }}</strong></div><button type="button" @click="toggleService(service.id)">{{ selectedServiceIds.includes(service.id) ? 'Remove' : 'Select service' }}</button></article><div v-if="!services.length" class="workspace-empty"><WashingMachine :size="27"/><h2>Cleaning services aren’t listed yet</h2><p>Our team can help with service availability and booking details.</p><a class="workspace-primary" :href="BUSINESS_CONTACT.whatsappLink" target="_blank" rel="noopener noreferrer">Ask GAF about cleaning</a></div></section><form class="booking-panel" @submit.prevent="run(async () => { if (!selectedServiceIds.length) throw new Error('Select at least one cleaning service.'); await customerService.createCleaningBooking({ branchId: selectedBranch, scheduledAt: new Date(bookingAt).toISOString(), notes: bookingNotes, items: selectedServiceIds.map(serviceId => ({ serviceId, quantity: bookingQuantity })) }) }, 'Your cleaning booking has been submitted.')"><h2>Request a booking</h2><div v-if="!services.length" class="booking-unavailable">Online booking is paused until cleaning services are listed. Please contact GAF to arrange a booking.</div><label>Branch<select v-model="selectedBranch" required><option value="">Choose branch</option><option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }} · {{ b.city }}</option></select></label><label>Preferred date and time<input v-model="bookingAt" type="datetime-local" required/></label><label>Quantity per selected service<input v-model.number="bookingQuantity" type="number" min="1" max="20" required/></label><label>Instructions<textarea v-model="bookingNotes" rows="3" maxlength="1000" placeholder="Tell us about the space or any special requirements"/></label><button class="workspace-primary full" :disabled="saving || !services.length || !branches.length || !selectedServiceIds.length">{{ saving ? 'Submitting…' : 'Submit booking request' }} <ArrowRight :size="16"/></button></form></div><section class="workspace-records"><h2>Recent cleaning bookings</h2><div v-if="!rows.length" class="record-empty">No cleaning bookings yet.</div><article v-for="booking in rows" :key="booking.id" class="record-row"><div><b>{{ booking.bookingNumber }}</b><small>{{ new Date(booking.scheduledAt).toLocaleString('en-GH') }}</small></div><span>{{ booking.status }}</span><strong>{{ currency(booking.totalAmount) }}</strong></article></section></template>

        <template v-else-if="section === 'orders'"><div v-if="!rows.length" class="workspace-empty"><Package :size="27"/><h2>No orders yet</h2><p>Your laundry and shop orders will appear here.</p></div><article v-for="order in rows" :key="order.id" class="record-row order-row"><div><b>{{ order.orderNumber }}</b><small>{{ order.type === 'LAUNDRY' ? 'Laundry' : 'Shop' }} · {{ new Date(order.createdAt).toLocaleDateString('en-GH') }}</small></div><span>{{ order.status }}</span><strong>{{ currency(order.totalAmount) }}</strong><RouterLink v-if="order.type === 'LAUNDRY' && order.passportToken" class="passport-order-link" :to="`/passport/${order.passportToken}`"><WashingMachine :size="14"/> Care passport</RouterLink><button v-if="order.payments?.[0]?.status !== 'SUCCESSFUL' && order.status !== 'CANCELLED'" :disabled="saving" @click="payOrder(order)">{{ saving ? 'Connecting…' : 'Pay securely' }}</button><span v-else-if="order.payments?.[0]?.status === 'SUCCESSFUL'" class="paid-pill">Paid</span></article></template>

        <template v-else-if="section === 'addresses'"><form class="address-form" @submit.prevent="run(async () => { if (editingAddressId) await customerService.updateAddress(editingAddressId, addressForm); else await customerService.createAddress(addressForm); clearAddressForm() }, editingAddressId ? 'Address updated.' : 'Address saved.')"><h2>{{ editingAddressId ? 'Edit delivery address' : 'Add a delivery address' }}</h2><div class="form-grid"><label>Label<input v-model="addressForm.label" maxlength="50" placeholder="Home"/></label><label>Address<input v-model="addressForm.addressLine" required minlength="3" maxlength="150"/></label><label>City<input v-model="addressForm.city" required/></label><label>Region<input v-model="addressForm.region" required/></label><label class="span-all">Landmark<input v-model="addressForm.landmark"/></label></div><button class="workspace-primary" :disabled="saving">{{ editingAddressId ? 'Save address changes' : 'Save address' }}</button><button v-if="editingAddressId" type="button" class="plain-action" @click="clearAddressForm">Cancel</button></form><div class="address-list"><article v-for="address in addresses" :key="address.id" class="address-card"><MapPin :size="20"/><div><b>{{ address.label || 'Address' }}</b><p>{{ address.addressLine }}, {{ address.city }}, {{ address.region }}</p><small v-if="address.landmark">Near {{ address.landmark }}</small></div><span v-if="address.isDefault" class="default-pill">Default</span><button v-else @click="run(() => customerService.setDefaultAddress(address.id), 'Default address updated.')">Make default</button><button @click="editAddress(address)">Edit</button><button class="remove-item" aria-label="Delete address" @click="run(() => customerService.deleteAddress(address.id), 'Address removed.')"><Trash2 :size="16"/></button></article></div></template>

        <template v-else-if="section === 'notifications'"><div v-if="!rows.length" class="workspace-empty"><Bell :size="27"/><h2>You’re all caught up</h2><p>Service updates and account notices will appear here.</p></div><article v-for="item in rows" :key="item.id" class="notification-row" :class="{ unread: !item.isRead }"><div><b>{{ item.title }}</b><p>{{ item.message }}</p><small>{{ new Date(item.createdAt).toLocaleString('en-GH') }}</small></div><button v-if="!item.isRead" @click="run(() => customerService.readNotification(item.id), 'Notification marked as read.')">Mark read</button><Check v-else :size="18"/></article></template>

        <template v-else-if="section === 'profile'"><form class="profile-form" @submit.prevent="run(async () => { await customerService.updateProfile(profile); auth.user = { ...auth.user!, ...profile } }, 'Profile updated.')"><span class="profile-icon"><CircleUserRound :size="28"/></span><label>First name<input v-model="profile.firstName" required minlength="2"/></label><label>Last name<input v-model="profile.lastName" required minlength="2"/></label><label>Email<input :value="profile.email" type="email" disabled/></label><label>Phone<input v-model="profile.phone" type="tel"/></label><button class="workspace-primary" :disabled="saving">Save changes</button></form><form class="profile-form password-form" @submit.prevent="changePassword"><h2>Change password</h2><label>Current password<input v-model="passwords.current" type="password" autocomplete="current-password" required/></label><label>New password<input v-model="passwords.next" type="password" autocomplete="new-password" minlength="12" required/></label><label>Confirm new password<input v-model="passwords.confirm" type="password" autocomplete="new-password" minlength="12" required/></label><button class="workspace-primary" :disabled="saving">Update password</button></form></template>
      </template>
      <div v-if="selectedProduct" class="product-modal-backdrop" @click.self="selectedProduct = null" @keydown.esc="selectedProduct = null"><section class="product-modal" role="dialog" aria-modal="true" :aria-label="selectedProduct.name"><button class="modal-close" aria-label="Close product details" @click="selectedProduct = null">×</button><div class="modal-product-image"><img v-if="selectedProduct.imageUrl" :src="selectedProduct.imageUrl" :alt="selectedProduct.name"/><ShoppingBag v-else :size="42"/></div><div class="modal-product-info"><small>{{ selectedProduct.category?.name || 'GAF product' }}</small><h2>{{ selectedProduct.name }}</h2><p>{{ selectedProduct.description || 'A GAF Executive Laundry product.' }}</p><strong>{{ currency(selectedProduct.price) }}</strong><span>{{ selectedProduct.stock }} in stock</span><button class="workspace-primary" :disabled="saving || selectedProduct.stock < 1" @click="run(() => customerService.addToCart(selectedProduct!.id), 'Added to your cart.')"><Plus :size="16"/>Add to cart</button></div></section></div>
    </main>
  </div>
</template>
