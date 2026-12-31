<script setup lang="ts">
import {
  ref,
  computed,
  watch,
  onMounted,
} from 'vue'

import {
  useRoute,
  useRouter,
  RouterLink,
} from 'vue-router'

import {
  ArrowLeft,
  ArrowRight,
  Search,
  Shirt,
  Sparkles,
  Wind,
  Waves,
  Crown,
  Clock,
  CheckCircle2,
  Package,
  ShoppingBag,
  RefreshCw,
  AlertCircle,
  ChevronRight,
  WashingMachine,
} from 'lucide-vue-next'

import {
  laundryService,
  type LaundryPackage,
  type LaundryBranch,
} from '../services/laundry.service'
import { customerService } from '../services/customer.service'

const route = useRoute()
const router = useRouter()

const packages = ref<LaundryPackage[]>([])
const branches = ref<LaundryBranch[]>([])

const selectedPackage = ref<LaundryPackage | null>(null)

const loading = ref(true)
const submitting = ref(false)

const errorMessage = ref('')
const successMessage = ref('')

const searchQuery = ref('')
const selectedCategory = ref('ALL')

const quantity = ref(1)
const branchId = ref('')
const pickupDate = ref('')
const notes = ref('')

const categories = [
  {
    name: 'All Services',
    value: 'ALL',
    icon: ShoppingBag,
  },
  {
    name: 'Washing & Drying',
    value: 'WASHING_DRYING',
    icon: WashingMachine,
  },
  {
    name: 'Washing & Ironing',
    value: 'WASHING_IRONING',
    icon: Shirt,
  },
  {
    name: 'Ironing Only',
    value: 'IRONING',
    icon: Wind,
  },
  {
    name: 'Dry Cleaning',
    value: 'DRY_CLEANING',
    icon: Waves,
  },
  {
    name: 'Folding Services',
    value: 'FOLDING',
    icon: Package,
  },
  {
    name: 'Premium Garment Care',
    value: 'PREMIUM_CARE',
    icon: Crown,
  },
]

const packageId = computed(() => {
  const value = route.params.packageId

  return typeof value === 'string' ? value : ''
})

const isBooking = computed(() =>
  route.path.endsWith('/book'),
)

const isDetails = computed(() =>
  Boolean(packageId.value) && !isBooking.value,
)

const filteredPackages = computed(() => {
  return packages.value.filter((item) => {
    const matchesCategory =
      selectedCategory.value === 'ALL' ||
      item.category === selectedCategory.value

    const query = searchQuery.value.toLowerCase().trim()

    const matchesSearch =
      !query ||
      item.name.toLowerCase().includes(query) ||
      (item.description ?? '').toLowerCase().includes(query)

    return matchesCategory && matchesSearch
  })
})

const featuredPackages = computed(() =>
  filteredPackages.value.filter(
    (item) => item.isFeatured,
  ),
)

const regularPackages = computed(() =>
  filteredPackages.value.filter(
    (item) => !item.isFeatured,
  ),
)

const totalPrice = computed(() => {
  if (!selectedPackage.value) return 0

  return (
    Number(selectedPackage.value.price) *
    quantity.value
  )
})

function formatCurrency(value: number | string) {
  return new Intl.NumberFormat('en-GH', {
    style: 'currency',
    currency: 'GHS',
    minimumFractionDigits: 2,
  }).format(Number(value))
}

function formatCategory(value: string) {
  return (
    categories.find((item) => item.value === value)?.name ??
    value.replaceAll('_', ' ')
  )
}

function formatTurnaround(hours: number | null) {
  if (!hours) return 'To be confirmed'

  if (hours < 24) {
    return `${hours} hours`
  }

  const days = Math.ceil(hours / 24)

  return `${days} ${days === 1 ? 'day' : 'days'}`
}

function getErrorMessage(error: unknown) {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error
  ) {
    const response = (
      error as {
        response?: {
          data?: {
            message?: string | string[]
          }
        }
      }
    ).response?.data

    const message = response?.message

    if (Array.isArray(message)) {
      return message.join(', ')
    }

    if (message) return message
  }

  return 'Something went wrong. Please try again.'
}

async function loadPackages() {
  loading.value = true
  errorMessage.value = ''

  try {
    packages.value = await laundryService.getPackages()

  } catch (error) {
    errorMessage.value = getErrorMessage(error)

  } finally {
    loading.value = false
  }
}

async function loadDetails(id: string) {
  loading.value = true
  errorMessage.value = ''

  try {
    selectedPackage.value =
      await laundryService.getPackage(id)

  } catch (error) {
    errorMessage.value = getErrorMessage(error)

  } finally {
    loading.value = false
  }
}

async function loadBranches() {
  try {
    branches.value = await laundryService.getBranches()

    const existingBranchIsAvailable = branches.value.some(
      (branch) => branch.id === branchId.value,
    )

    if (!existingBranchIsAvailable) {
      branchId.value = branches.value[0]?.id ?? ''
    }

  } catch (error) {
    errorMessage.value = getErrorMessage(error)
  }
}

async function loadPage() {
  successMessage.value = ''
  errorMessage.value = ''

  if (packageId.value) {
    await loadDetails(packageId.value)

    if (isBooking.value && selectedPackage.value) {
      await loadBranches()
    }

  } else {
    selectedPackage.value = null
    await loadPackages()
  }
}

function openDetails(item: LaundryPackage) {
  router.push(`/customer/laundry/${item.id}`)
}

function bookService(item: LaundryPackage) {
  router.push(`/customer/laundry/${item.id}/book`)
}

async function submitBooking() {
  if (!selectedPackage.value) return

  if (!branchId.value) {
    errorMessage.value = 'Please select a branch.'
    return
  }

  if (quantity.value < 1) {
    errorMessage.value = 'Quantity must be at least one.'
    return
  }

  submitting.value = true
  errorMessage.value = ''

  try {
    const result = await laundryService.createOrder({
      packageId: selectedPackage.value.id,
      branchId: branchId.value,
      quantity: quantity.value,
      pickupDate: pickupDate.value
        ? new Date(pickupDate.value).toISOString()
        : undefined,
      notes: notes.value.trim() || undefined,
    })

    successMessage.value =
      result.message ?? 'Booking submitted successfully.'

    const orderNumber = result.order?.orderNumber

    router.push({ name: 'customer-workspace', params: { section: 'orders' }, query: { submitted: orderNumber } })

  } catch (error) {
    errorMessage.value = getErrorMessage(error)

  } finally {
    submitting.value = false
  }
}

async function addPackageToCart(item: LaundryPackage) {
  submitting.value = true
  errorMessage.value = ''
  successMessage.value = ''
  try {
    await customerService.addLaundryToCart(item.id)
    await router.push('/customer/cart')
  } catch (error) {
    errorMessage.value = getErrorMessage(error)
  } finally {
    submitting.value = false
  }
}

watch(
  () => route.fullPath,
  () => {
    loadPage()
  },
)

onMounted(loadPage)
</script>

<template>
  <div class="laundry-page">

    <!-- HEADER -->

    <header class="laundry-header">

      <div class="laundry-header-inner">

        <RouterLink
          to="/customer/dashboard"
          class="laundry-brand"
        >
          <div class="laundry-brand-symbol">
            GAF
          </div>

          <div>
            <strong>GAF EXECUTIVE</strong>
            <span>LAUNDRY & CLEANING</span>
          </div>
        </RouterLink>

        <div class="laundry-header-actions">

          <RouterLink to="/customer/dashboard">
            Dashboard
          </RouterLink>

          <span class="laundry-header-divider"></span>

          <span class="laundry-customer-label">
            CUSTOMER PORTAL
          </span>

        </div>

      </div>

    </header>

    <main class="laundry-container">

      <!-- BREADCRUMB -->

      <div class="laundry-breadcrumb">

        <RouterLink to="/customer/dashboard">
          Dashboard
        </RouterLink>

        <ChevronRight :size="14" />

        <span>Laundry Services</span>

        <template v-if="isDetails">
          <ChevronRight :size="14" />
          <span>
            {{ isBooking ? 'Booking' : 'Service details' }}
          </span>
        </template>

      </div>

      <!-- LOADING -->

      <div v-if="loading" class="laundry-loading">
        <RefreshCw class="spin" :size="27" />
        <p>Loading laundry services...</p>
      </div>

      <!-- ERROR -->

      <div v-else-if="errorMessage && !selectedPackage && !packages.length"
        class="laundry-error">

        <AlertCircle :size="30" />

        <h2>Unable to load services</h2>

        <p>{{ errorMessage }}</p>

        <button @click="loadPage">
          Try again
        </button>

      </div>

      <template v-else>

        <!-- SERVICES LANDING PAGE -->

        <template v-if="!isDetails">

          <section class="laundry-hero">

            <div class="laundry-hero-content">

              <span class="laundry-eyebrow">
                PROFESSIONAL GARMENT CARE
              </span>

              <h1>
                Laundry care,
                <br>
                <em>made effortless.</em>
              </h1>

              <p>
                From everyday washing to premium garment care,
                we treat every fabric with attention and care.
              </p>

              <a href="#available-services"
                class="laundry-primary-button">

                Explore services
                <ArrowRight :size="17" />

              </a>

            </div>

            <div class="laundry-hero-decoration">

              <div class="laundry-hero-circle">
                <WashingMachine :size="85" />
              </div>

              <span>CARE IN EVERY DETAIL</span>

            </div>

          </section>

          <!-- INTRODUCTION -->

          <section class="laundry-introduction">

            <div>
              <span class="laundry-section-label">
                OUR SERVICES
              </span>

              <h2>
                Find the right care for your clothes.
              </h2>

              <p>
                Explore our laundry packages and choose the
                service that suits your needs.
              </p>
            </div>

            <div class="laundry-service-count">
              <strong>{{ packages.length }}</strong>
              <span>Available packages</span>
            </div>

          </section>

          <!-- SEARCH -->

          <section
            class="laundry-search-section"
            id="available-services"
          >

            <div class="laundry-search-box">

              <Search :size="19" />

              <input
                v-model="searchQuery"
                type="search"
                placeholder="Search laundry services..."
              />

            </div>

            <button
              class="laundry-refresh"
              @click="loadPackages"
            >
              <RefreshCw :size="16" />
              Refresh
            </button>

          </section>

          <!-- CATEGORIES -->

          <section class="laundry-categories">

            <button
              v-for="category in categories"
              :key="category.value"
              :class="{
                'category-selected':
                  selectedCategory === category.value,
              }"
              @click="selectedCategory = category.value"
            >

              <component
                :is="category.icon"
                :size="16"
              />

              {{ category.name }}

            </button>

          </section>

          <!-- FEATURED SERVICES -->

          <section
            v-if="featuredPackages.length"
            class="laundry-section"
          >

            <div class="laundry-section-heading">

              <div>
                <span class="laundry-section-label">
                  HANDPICKED FOR YOU
                </span>

                <h2>Featured services</h2>
              </div>

              <span class="featured-label">
                FEATURED
              </span>

            </div>

            <div class="laundry-services-grid">

              <article
                v-for="item in featuredPackages"
                :key="item.id"
                class="laundry-service-card featured-card"
              >

                <img
                  v-if="item.imageUrl"
                  class="service-card-image"
                  :src="item.imageUrl"
                  :alt="item.name"
                  loading="lazy"
                />

                <div class="service-card-top">

                  <div class="service-card-icon">
                    <Sparkles :size="24" />
                  </div>

                  <span class="featured-badge">
                    Featured
                  </span>

                </div>

                <span class="service-category">
                  {{ formatCategory(item.category) }}
                </span>

                <h3>{{ item.name }}</h3>

                <p>{{ item.description }}</p>

                <div class="service-card-price">

                  <strong>
                    {{ formatCurrency(item.price) }}
                  </strong>

                  <span>per package</span>

                </div>

                <div class="service-card-footer">

                  <button
                    class="service-details-button"
                    @click="openDetails(item)"
                  >
                    View details
                    <ArrowRight :size="16" />
                  </button>

                  <button
                    class="laundry-cart-button"
                    :disabled="submitting"
                    @click="addPackageToCart(item)"
                  >
                    <ShoppingBag :size="15" />
                    Add to cart
                  </button>

                </div>

              </article>

            </div>

          </section>

          <!-- ALL SERVICES -->

          <section class="laundry-section">

            <div class="laundry-section-heading">

              <div>
                <span class="laundry-section-label">
                  OUR PACKAGES
                </span>

                <h2>
                  {{ selectedCategory === 'ALL'
                    ? 'All laundry services'
                    : formatCategory(selectedCategory)
                  }}
                </h2>

                <p>
                  Choose a package to view its details and pricing.
                </p>
              </div>

              <span class="laundry-results-count">
                {{ filteredPackages.length }} services
              </span>

            </div>

            <div
              v-if="regularPackages.length"
              class="laundry-services-grid"
            >

              <article
                v-for="item in regularPackages"
                :key="item.id"
                class="laundry-service-card"
              >

                <img
                  v-if="item.imageUrl"
                  class="service-card-image"
                  :src="item.imageUrl"
                  :alt="item.name"
                  loading="lazy"
                />

                <div class="service-card-top">

                  <div class="service-card-icon">
                    <Shirt :size="24" />
                  </div>

                  <span class="service-category">
                    {{ formatCategory(item.category) }}
                  </span>

                </div>

                <h3>{{ item.name }}</h3>

                <p>{{ item.description }}</p>

                <div class="service-turnaround">

                  <Clock :size="15" />

                  {{ formatTurnaround(item.turnaroundHours) }}

                </div>

                <div class="service-card-price">

                  <strong>
                    {{ formatCurrency(item.price) }}
                  </strong>

                  <span>per package</span>

                </div>

                <div class="service-card-footer">
                  <button
                    class="service-details-button"
                    @click="openDetails(item)"
                  >
                    View details
                    <ArrowRight :size="16" />
                  </button>
                  <button
                    class="laundry-cart-button"
                    :disabled="submitting"
                    @click="addPackageToCart(item)"
                  >
                    <ShoppingBag :size="15" />
                    Add to cart
                  </button>
                </div>

              </article>

            </div>

            <div
              v-if="!filteredPackages.length"
              class="laundry-empty"
            >

              <ShoppingBag :size="35" />

              <h3>No services found</h3>

              <p>
                Try another category or search term.
              </p>

              <button
                @click="selectedCategory = 'ALL'; searchQuery = ''"
              >
                Clear filters
              </button>

            </div>

          </section>

        </template>

        <!-- SERVICE DETAILS -->

        <section
          v-else-if="isDetails && selectedPackage"
          class="laundry-details-page"
        >

          <button
            class="laundry-back-button"
            @click="router.push('/customer/laundry')"
          >
            <ArrowLeft :size="17" />
            Back to services
          </button>

          <div class="laundry-details-grid">

            <div class="laundry-details-main">

              <img
                v-if="selectedPackage.imageUrl"
                class="laundry-detail-image"
                :src="selectedPackage.imageUrl"
                :alt="selectedPackage.name"
              />

              <span class="laundry-section-label">
                {{ formatCategory(selectedPackage.category) }}
              </span>

              <h1>{{ selectedPackage.name }}</h1>

              <p class="laundry-details-description">
                {{ selectedPackage.description }}
              </p>

              <div class="laundry-details-price">

                <span>Service price</span>

                <strong>
                  {{ formatCurrency(selectedPackage.price) }}
                </strong>

              </div>

              <div class="laundry-detail-block">

                <h2>What's included</h2>

                <div
                  v-if="selectedPackage.includes.length"
                  class="laundry-includes"
                >

                  <div
                    v-for="feature in selectedPackage.includes"
                    :key="feature"
                  >

                    <CheckCircle2 :size="18" />

                    {{ feature }}

                  </div>

                </div>

                <p v-else>
                  Contact our team for package inclusions.
                </p>

              </div>

              <div class="laundry-detail-block">

                <h2>Estimated turnaround</h2>

                <div class="laundry-turnaround-card">

                  <Clock :size="22" />

                  <div>
                    <strong>
                      {{
                        formatTurnaround(
                          selectedPackage.turnaroundHours,
                        )
                      }}
                    </strong>

                    <span>
                      Estimated processing time
                    </span>
                  </div>

                </div>

              </div>

            </div>

            <aside class="laundry-booking-card">

              <span class="laundry-section-label">
                READY TO GET STARTED?
              </span>

              <h2>Book this service</h2>

              <p>
                Select this package and proceed to arrange
                your laundry booking.
              </p>

              <div class="booking-price">

                <span>Package price</span>

                <strong>
                  {{ formatCurrency(selectedPackage.price) }}
                </strong>

              </div>

              <button
                class="laundry-primary-button full-button"
                @click="bookService(selectedPackage!)"
              >

                Book now
                <ArrowRight :size="17" />

              </button>

              <button
                class="laundry-cart-button laundry-cart-button-full"
                :disabled="submitting"
                @click="addPackageToCart(selectedPackage!)"
              >
                Add laundry to cart
              </button>

              <div class="booking-assurance">
                <CheckCircle2 :size="16" />
                Secure customer booking
              </div>

            </aside>

          </div>

        </section>

        <!-- BOOKING PAGE -->

        <section
          v-else-if="isBooking && selectedPackage"
          class="laundry-booking-page"
        >

          <button
            class="laundry-back-button"
            @click="router.push(`/customer/laundry/${selectedPackage!.id}`)"
          >
            <ArrowLeft :size="17" />
            Back to service
          </button>

          <div class="laundry-booking-heading">

            <span class="laundry-section-label">
              CUSTOMER BOOKING
            </span>

            <h1>Book your laundry service.</h1>

            <p>
              Complete the information below to submit your booking.
            </p>

          </div>

          <div class="laundry-booking-layout">

            <form
              class="laundry-booking-form"
              @submit.prevent="submitBooking"
            >

              <div class="booking-form-section">

                <h2>Selected service</h2>

                <div class="selected-service">

                  <div class="service-card-icon">
                    <Shirt :size="23" />
                  </div>

                  <div>
                    <strong>{{ selectedPackage.name }}</strong>

                    <span>
                      {{ formatCategory(selectedPackage.category) }}
                    </span>
                  </div>

                </div>

              </div>

              <div class="booking-form-section">

                <h2>Booking details</h2>

                <label>
                  Select branch

                  <select
                    v-model="branchId"
                    required
                  >

                    <option value="" disabled>
                      Choose a branch
                    </option>

                    <option
                      v-for="branch in branches"
                      :key="branch.id"
                      :value="branch.id"
                    >
                      {{ branch.name }} —
                      {{ branch.city }}
                    </option>

                  </select>

                </label>

                <label>
                  Quantity

                  <input
                    v-model.number="quantity"
                    type="number"
                    min="1"
                    max="100"
                    required
                  />

                </label>

                <label>
                  Preferred pickup date

                  <input
                    v-model="pickupDate"
                    type="datetime-local"
                    :min="new Date(Date.now() + 3600000).toISOString().slice(0, 16)"
                  />

                </label>

                <label>
                  Special instructions

                  <textarea
                    v-model="notes"
                    rows="4"
                    maxlength="1000"
                    placeholder="Any special garment care instructions?"
                  ></textarea>

                </label>

              </div>

              <div
                v-if="errorMessage"
                class="booking-error"
              >
                {{ errorMessage }}
              </div>

              <button
                type="submit"
                class="laundry-primary-button full-button"
                :disabled="submitting || !branches.length"
              >

                {{ submitting
                  ? 'Submitting booking...'
                  : 'Confirm booking'
                }}

                <ArrowRight :size="17" />

              </button>

              <p
                v-if="!branches.length"
                class="booking-branch-warning"
              >
                No active branches are currently available.
                Please contact support.
              </p>

            </form>

            <aside class="laundry-booking-summary">

              <span class="laundry-section-label">
                ORDER SUMMARY
              </span>

              <h2>Your booking</h2>

              <div class="summary-item">

                <span>Service</span>

                <strong>{{ selectedPackage.name }}</strong>

              </div>

              <div class="summary-item">

                <span>Unit price</span>

                <strong>
                  {{ formatCurrency(selectedPackage.price) }}
                </strong>

              </div>

              <div class="summary-item">

                <span>Quantity</span>

                <div class="quantity-control">

                  <button
                    type="button"
                    @click="quantity = Math.max(1, quantity - 1)"
                  >
                    −
                  </button>

                  <strong>{{ quantity }}</strong>

                  <button
                    type="button"
                    @click="quantity = Math.min(100, quantity + 1)"
                  >
                    +
                  </button>

                </div>

              </div>

              <div class="summary-total">

                <span>Estimated total</span>

                <strong>
                  {{ formatCurrency(totalPrice) }}
                </strong>

              </div>

              <p>
                Final pricing is calculated using the package price
                stored on our server.
              </p>

            </aside>

          </div>

        </section>

      </template>

      <!-- FOOTER -->

      <footer class="laundry-footer">

        <p>
          © {{ new Date().getFullYear() }}
          GAF Executive Laundry. All rights reserved.
        </p>

        <span>Excellence in every service.</span>

      </footer>

    </main>

  </div>
</template>

<style scoped>
.laundry-page {
  min-height: 100vh;
  background: #f7f8fa;
  color: #14283f;
  font-family: 'DM Sans', sans-serif;
}

.laundry-header {
  position: sticky;
  top: 0;
  z-index: 50;
  background: #fff;
  border-bottom: 1px solid #e9edf1;
}

.laundry-header-inner {
  width: min(1400px, calc(100% - 48px));
  height: 76px;
  margin: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.laundry-brand {
  display: flex;
  align-items: center;
  gap: 11px;
}

.laundry-brand-symbol {
  width: 46px;
  height: 44px;
  display: grid;
  place-items: center;
  background: #b89b62;
  color: #fff;
  font-weight: 800;
}

.laundry-brand strong,
.laundry-brand span {
  display: block;
}

.laundry-brand strong {
  font-size: 12px;
  letter-spacing: 1px;
}

.laundry-brand span {
  margin-top: 4px;
  color: #88919c;
  font-size: 9px;
  letter-spacing: 1.3px;
}

.laundry-header-actions {
  display: flex;
  align-items: center;
  gap: 20px;
  font-size: 12px;
}

.laundry-header-divider {
  width: 1px;
  height: 24px;
  background: #e9edf1;
}

.laundry-customer-label,
.laundry-section-label,
.laundry-eyebrow {
  color: #b69a61;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.8px;
}

.laundry-container {
  width: min(1400px, calc(100% - 48px));
  margin: auto;
  padding: 28px 0 45px;
}

.laundry-breadcrumb {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 28px;
  color: #87919d;
  font-size: 12px;
}

.laundry-breadcrumb span:last-child {
  color: #14283f;
  font-weight: 700;
}

.laundry-hero {
  position: relative;
  min-height: 340px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 48px;
  overflow: hidden;
  background: #14283f;
  color: white;
}

.laundry-hero::before {
  position: absolute;
  width: 400px;
  height: 400px;
  right: 10%;
  top: -190px;
  border: 1px solid rgba(255,255,255,.09);
  border-radius: 50%;
  content: '';
}

.laundry-hero-content {
  position: relative;
  z-index: 1;
  max-width: 650px;
}

.laundry-hero h1 {
  margin: 22px 0 15px;
  color: white;
  font-family: 'Playfair Display', serif;
  font-size: clamp(36px, 5vw, 57px);
  line-height: 1.12;
}

.laundry-hero h1 em {
  color: #d9c59a;
}

.laundry-hero p {
  max-width: 550px;
  margin-bottom: 25px;
  color: #c3ccd6;
  font-size: 14px;
  line-height: 1.8;
}

.laundry-primary-button {
  min-height: 49px;
  display: inline-flex;
  justify-content: center;
  align-items: center;
  gap: 13px;
  padding: 0 22px;
  border: none;
  background: #d9c59a;
  color: #14283f;
  font-weight: 800;
  font-size: 13px;
  transition: .2s ease;
  cursor: pointer;
}

.laundry-primary-button:hover {
  background: #fff;
  transform: translateY(-2px);
}

.laundry-hero-decoration {
  position: relative;
  z-index: 1;
  display: grid;
  justify-items: center;
  gap: 16px;
  margin-right: 50px;
  color: #d9c59a;
  font-size: 9px;
  letter-spacing: 2px;
}

.laundry-hero-circle {
  width: 150px;
  height: 150px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(217,197,154,.4);
  border-radius: 50%;
}

.laundry-introduction {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 20px;
  margin: 65px 0 35px;
}

.laundry-introduction h2,
.laundry-section-heading h2,
.laundry-booking-heading h1,
.laundry-details-main h1 {
  margin: 13px 0;
  font-family: 'Playfair Display', serif;
  color: #14283f;
  font-size: 32px;
}

.laundry-introduction p,
.laundry-section-heading p {
  color: #81909e;
  font-size: 13px;
  line-height: 1.7;
}

.laundry-service-count {
  display: grid;
  text-align: right;
}

.laundry-service-count strong {
  color: #b69a61;
  font-family: 'Playfair Display', serif;
  font-size: 35px;
}

.laundry-service-count span {
  color: #81909e;
  font-size: 11px;
}

.laundry-search-section {
  display: flex;
  gap: 15px;
  margin-bottom: 22px;
}

.laundry-search-box {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 17px;
  height: 51px;
  background: white;
  border: 1px solid #e9edf1;
  color: #84909c;
}

.laundry-search-box input {
  width: 100%;
  border: 0;
  outline: none;
  background: transparent;
  color: #14283f;
  font: inherit;
  font-size: 13px;
}

.laundry-refresh {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0 18px;
  border: 1px solid #e9edf1;
  background: white;
  color: #14283f;
  font-size: 12px;
}

.laundry-categories {
  display: flex;
  gap: 9px;
  flex-wrap: wrap;
  margin-bottom: 55px;
}

.laundry-categories button {
  min-height: 40px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 15px;
  border: 1px solid #e6eaf0;
  background: white;
  color: #6f7c89;
  font-size: 11px;
  font-weight: 600;
}

.laundry-categories button.category-selected {
  background: #14283f;
  border-color: #14283f;
  color: white;
}

.laundry-section {
  margin-bottom: 55px;
}

.laundry-section-heading {
  display: flex;
  justify-content: space-between;
  align-items: end;
  margin-bottom: 25px;
}

.laundry-section-heading h2 {
  margin-bottom: 7px;
}

.featured-label,
.laundry-results-count {
  color: #b69a61;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1px;
}

.laundry-services-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.laundry-service-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 25px;
  background: white;
  border: 1px solid #e9edf1;
  transition: .2s ease;
  overflow: hidden;
  border-radius: 11px;
}

.service-card-image {
  display: block;
  width: calc(100% + 50px);
  height: 174px;
  margin: -25px -25px 22px;
  object-fit: cover;
  background: #eef0f1;
}

.laundry-detail-image {
  display: block;
  width: 100%;
  max-height: 430px;
  margin-bottom: 24px;
  border-radius: 12px;
  object-fit: cover;
  background: #eef0f1;
}

.laundry-service-card:hover {
  border-color: #b89b62;
  transform: translateY(-3px);
  box-shadow: 0 12px 30px rgba(20,40,63,.05);
}

.featured-card {
  border-top: 3px solid #b89b62;
}

.service-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.service-card-icon {
  width: 49px;
  height: 49px;
  display: grid;
  place-items: center;
  background: #f1f4f8;
  color: #b69a61;
}

.featured-badge {
  padding: 7px 10px;
  background: #f8f4e9;
  color: #a78a50;
  font-size: 10px;
  font-weight: 800;
}

.service-category {
  margin-bottom: 9px;
  color: #b69a61;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1.2px;
  text-transform: uppercase;
}

.laundry-service-card h3 {
  margin-bottom: 10px;
  color: #14283f;
  font-family: 'Playfair Display', serif;
  font-size: 21px;
}

.laundry-service-card > p {
  min-height: 60px;
  margin-bottom: 20px;
  color: #7e8995;
  font-size: 12px;
  line-height: 1.8;
}

.service-turnaround {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 20px;
  color: #85919d;
  font-size: 11px;
}

.service-card-price {
  display: flex;
  align-items: baseline;
  gap: 9px;
  margin-top: auto;
  margin-bottom: 20px;
}

.service-card-price strong {
  color: #14283f;
  font-family: 'Playfair Display', serif;
  font-size: 27px;
}

.service-card-price span {
  color: #89939e;
  font-size: 10px;
}

.service-details-button {
  width: 100%;
  min-height: 44px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 14px;
  border: 1px solid #e9edf1;
  background: white;
  color: #14283f;
  font-size: 12px;
  font-weight: 700;
  border-radius: 6px;
  cursor: pointer;
  transition: border-color .16s ease, background .16s ease, color .16s ease;
}

.service-details-button:hover {
  border-color: #b89b62;
  color: #a98b51;
}

.service-card-footer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 8px;
}

.laundry-cart-button {
  width: 100%;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 0 10px;
  border: 1px solid #14283f;
  border-radius: 6px;
  background: #14283f;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
  transition: background .16s ease, transform .16s ease;
}

.laundry-cart-button:hover:not(:disabled) {
  background: #244361;
  transform: translateY(-1px);
}

.laundry-cart-button:disabled {
  opacity: .6;
  cursor: wait;
}

.laundry-cart-button-full {
  width: 100%;
  margin-top: 10px;
}

.laundry-categories button,
.laundry-refresh,
.laundry-primary-button,
.laundry-back-button {
  border-radius: 6px;
  cursor: pointer;
  transition: background .16s ease, border-color .16s ease, color .16s ease, transform .16s ease;
}

.laundry-categories button:hover:not(.category-selected),
.laundry-refresh:hover,
.laundry-back-button:hover {
  border-color: #b69a61;
  color: #8f7440;
}

.laundry-categories button.category-selected:hover,
.laundry-primary-button:hover:not(:disabled) {
  transform: translateY(-1px);
}

.laundry-empty {
  padding: 75px 20px;
  text-align: center;
  background: white;
  color: #87919c;
}

.laundry-empty h3 {
  margin: 15px 0 8px;
  color: #14283f;
}

.laundry-empty p {
  font-size: 12px;
}

.laundry-empty button {
  margin-top: 20px;
  padding: 12px 18px;
  border: 0;
  background: #14283f;
  color: white;
}

.laundry-details-page,
.laundry-booking-page {
  padding: 20px 0 60px;
}

.laundry-back-button {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 35px;
  padding: 10px 0;
  border: 0;
  background: transparent;
  color: #687787;
  font-size: 12px;
}

.laundry-details-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 60px;
}

.laundry-details-main h1 {
  font-size: 43px;
}

.laundry-details-description {
  max-width: 680px;
  margin: 18px 0 30px;
  color: #7b8794;
  font-size: 14px;
  line-height: 1.9;
}

.laundry-details-price {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 25px;
  background: white;
  border: 1px solid #e9edf1;
}

.laundry-details-price span {
  color: #8a949f;
  font-size: 11px;
}

.laundry-details-price strong {
  font-family: 'Playfair Display', serif;
  font-size: 32px;
}

.laundry-detail-block {
  margin-top: 35px;
}

.laundry-detail-block h2,
.laundry-booking-card h2,
.laundry-booking-summary h2,
.booking-form-section h2 {
  margin-bottom: 20px;
  font-family: 'Playfair Display', serif;
  font-size: 22px;
}

.laundry-includes {
  display: grid;
  gap: 14px;
}

.laundry-includes div {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #6f7d8b;
  font-size: 13px;
}

.laundry-includes svg {
  color: #438d70;
}

.laundry-turnaround-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: white;
  border: 1px solid #e9edf1;
}

.laundry-turnaround-card div {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.laundry-turnaround-card span {
  color: #88929c;
  font-size: 11px;
}

.laundry-booking-card,
.laundry-booking-summary {
  align-self: start;
  padding: 28px;
  background: white;
  border: 1px solid #e9edf1;
}

.laundry-booking-card h2 {
  margin-top: 15px;
}

.laundry-booking-card > p {
  color: #87919c;
  font-size: 12px;
  line-height: 1.8;
}

.booking-price {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 25px 0;
  padding: 18px 0;
  border-top: 1px solid #e9edf1;
  border-bottom: 1px solid #e9edf1;
}

.booking-price span {
  color: #89939e;
  font-size: 11px;
}

.booking-price strong {
  font-size: 17px;
}

.full-button {
  width: 100%;
}

.booking-assurance {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 18px;
  color: #6b8b78;
  font-size: 11px;
}

.laundry-booking-heading {
  margin-bottom: 35px;
}

.laundry-booking-heading p {
  color: #83909c;
  font-size: 13px;
}

.laundry-booking-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 350px;
  gap: 30px;
  align-items: start;
}

.laundry-booking-form {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.booking-form-section {
  padding: 28px;
  background: white;
  border: 1px solid #e9edf1;
}

.booking-form-section h2 {
  font-size: 20px;
}

.selected-service {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 15px;
  background: #f7f8fa;
}

.selected-service div:last-child {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.selected-service strong {
  font-size: 13px;
}

.selected-service span {
  color: #87919c;
  font-size: 10px;
}

.booking-form-section label {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-bottom: 20px;
  color: #34465a;
  font-size: 12px;
  font-weight: 700;
}

.booking-form-section label:last-child {
  margin-bottom: 0;
}

.booking-form-section input,
.booking-form-section select,
.booking-form-section textarea {
  width: 100%;
  min-height: 47px;
  padding: 12px;
  border: 1px solid #e5e9ee;
  outline: none;
  background: white;
  color: #14283f;
  font: inherit;
  font-size: 12px;
}

.booking-form-section textarea {
  resize: vertical;
}

.booking-form-section input:focus,
.booking-form-section select:focus,
.booking-form-section textarea:focus {
  border-color: #b89b62;
}

.laundry-booking-summary {
  position: sticky;
  top: 100px;
}

.laundry-booking-summary h2 {
  margin-top: 15px;
}

.summary-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 17px 0;
  border-bottom: 1px solid #e9edf1;
  font-size: 11px;
}

.summary-item span {
  color: #84909d;
}

.summary-item strong {
  text-align: right;
}

.quantity-control {
  display: flex;
  align-items: center;
  gap: 13px;
}

.quantity-control button {
  width: 27px;
  height: 27px;
  border: 1px solid #e9edf1;
  background: #f7f8fa;
  color: #14283f;
}

.summary-total {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 24px 0;
}

.summary-total span {
  font-size: 12px;
  color: #84909d;
}

.summary-total strong {
  color: #14283f;
  font-size: 20px;
}

.laundry-booking-summary > p {
  color: #929ca6;
  font-size: 10px;
  line-height: 1.7;
}

.laundry-loading,
.laundry-error {
  min-height: 350px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 15px;
  text-align: center;
  color: #82909d;
}

.laundry-error h2 {
  color: #14283f;
}

.laundry-error button {
  padding: 12px 20px;
  border: 0;
  background: #14283f;
  color: white;
}

.booking-error {
  padding: 13px;
  background: #fff0f0;
  color: #b64040;
  font-size: 12px;
}

.booking-branch-warning {
  margin-top: 12px;
  color: #b64040;
  font-size: 11px;
}

.laundry-primary-button:disabled {
  opacity: .55;
  cursor: not-allowed;
}

.spin {
  animation: laundry-spin 1s linear infinite;
}

@keyframes laundry-spin {
  to {
    transform: rotate(360deg);
  }
}

.laundry-footer {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  margin-top: 65px;
  padding-top: 25px;
  border-top: 1px solid #e5e9ed;
  color: #8a949f;
  font-size: 10px;
}

@media (max-width: 1000px) {
  .laundry-services-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .laundry-details-grid {
    grid-template-columns: 1fr 300px;
    gap: 25px;
  }
}

@media (max-width: 760px) {
  .laundry-header-inner,
  .laundry-container {
    width: calc(100% - 30px);
  }

  .laundry-header-inner {
    height: 65px;
  }

  .laundry-customer-label,
  .laundry-header-divider {
    display: none;
  }

  .laundry-hero {
    min-height: 320px;
    padding: 30px 24px;
  }

  .laundry-hero-decoration {
    display: none;
  }

  .laundry-hero h1 {
    font-size: 38px;
  }

  .laundry-introduction {
    align-items: start;
    flex-direction: column;
    margin-top: 45px;
  }

  .laundry-service-count {
    text-align: left;
  }

  .laundry-introduction h2,
  .laundry-section-heading h2 {
    font-size: 26px;
  }

  .laundry-search-section {
    flex-direction: column;
  }

  .laundry-refresh {
    min-height: 42px;
    justify-content: center;
  }

  .laundry-categories {
    flex-wrap: nowrap;
    overflow-x: auto;
    padding-bottom: 12px;
  }

  .laundry-categories button {
    flex-shrink: 0;
  }

  .laundry-services-grid {
    grid-template-columns: 1fr;
  }

  .laundry-service-card > p {
    min-height: auto;
  }

  .service-card-image {
    height: 190px;
  }

  .laundry-section-heading {
    align-items: start;
    gap: 10px;
  }

  .laundry-details-grid,
  .laundry-booking-layout {
    grid-template-columns: 1fr;
  }

  .laundry-details-main h1 {
    font-size: 35px;
  }

  .laundry-booking-summary {
    position: static;
  }

  .laundry-footer {
    flex-direction: column;
    line-height: 1.7;
  }
}

@media (max-width: 420px) {
  .service-card-footer {
    grid-template-columns: 1fr;
  }

  .service-details-button,
  .laundry-cart-button {
    min-height: 46px;
  }
}

@media (min-width: 761px) and (max-width: 1050px) {
  .laundry-hero-decoration {
    margin-right: 0;
  }
}
</style>
