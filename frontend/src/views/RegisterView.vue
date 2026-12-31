<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

import {
  ArrowLeft,
  UserPlus,
  Eye,
  EyeOff,
  LoaderCircle,
} from 'lucide-vue-next'

import { useAuthStore } from '../stores/auth.store'
import { getErrorMessage } from '../services/auth.service'
import { BUSINESS_CONTACT } from '../config/contact'

const router = useRouter()
const authStore = useAuthStore()

const firstName = ref('')
const lastName = ref('')
const email = ref('')
const phone = ref('')
const password = ref('')
const confirmPassword = ref('')

const showPassword = ref(false)
const showConfirmPassword = ref(false)

const loading = ref(false)
const error = ref('')
const success = ref('')

const submitRegistration = async () => {
  error.value = ''
  success.value = ''

  if (
    !firstName.value.trim() ||
    !lastName.value.trim() ||
    !email.value.trim() ||
    !password.value
  ) {
    error.value = 'Please complete all required fields.'
    return
  }

  if (firstName.value.trim().length > 50 ||
      lastName.value.trim().length > 50) {
    error.value = 'Names must not exceed 50 characters.'
    return
  }

  if (password.value.length < 8 || password.value.length > 72) {
    error.value = 'Password must contain between 8 and 72 characters.'
    return
  }

  if (password.value !== confirmPassword.value) {
    error.value = 'Your passwords do not match.'
    return
  }

  const cleanPhone = phone.value.trim()

  if (cleanPhone && !/^\+?[0-9]{10,15}$/.test(cleanPhone)) {
    error.value = 'Enter a valid phone number, including country code if needed.'
    return
  }

  loading.value = true

  try {
    const response = await authStore.register({
      firstName: firstName.value.trim(),
      lastName: lastName.value.trim(),
      email: email.value.trim().toLowerCase(),
      phone: cleanPhone || undefined,
      password: password.value,
    })

    success.value = response.message || 'Account created successfully.'

    password.value = ''
    confirmPassword.value = ''

    await router.push({
      path: '/login',
      query: {
        registered: 'true',
      },
    })
  } catch (err: unknown) {
    error.value = getErrorMessage(err)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="auth-page">
    <div class="auth-container">

      <RouterLink to="/" class="auth-back">
        <ArrowLeft :size="17" />
        Back to Home
      </RouterLink>

      <div class="auth-brand">
        <span class="auth-brand-symbol">GAF</span>

        <div>
          <strong>GAF EXECUTIVE</strong>
          <small>LAUNDRY & CLEANING</small>
        </div>
      </div>

      <section class="auth-card">

        <div class="auth-icon">
          <UserPlus :size="25" />
        </div>

        <span class="auth-eyebrow">
          JOIN GAF EXECUTIVE
        </span>

        <h1>Create account.</h1>

        <p class="auth-description">
          Create your account to access our laundry and cleaning services.
        </p>

        <form class="auth-form" @submit.prevent="submitRegistration">

          <div class="auth-field">
            <label for="firstName">First Name</label>

            <input
              id="firstName"
              v-model="firstName"
              type="text"
              placeholder="Enter your first name"
              autocomplete="given-name"
              maxlength="50"
              required
            />
          </div>

          <div class="auth-field">
            <label for="lastName">Last Name</label>

            <input
              id="lastName"
              v-model="lastName"
              type="text"
              placeholder="Enter your last name"
              autocomplete="family-name"
              maxlength="50"
              required
            />
          </div>

          <div class="auth-field">
            <label for="email">Email Address</label>

            <input
              id="email"
              v-model="email"
              type="email"
              placeholder="Enter your email address"
              autocomplete="email"
              maxlength="254"
              required
            />
          </div>

          <div class="auth-field">
            <label for="phone">Phone Number (Optional)</label>

            <input
              id="phone"
              v-model="phone"
              type="tel"
              placeholder="e.g. +233241234567"
              autocomplete="tel"
            />
          </div>

          <div class="auth-field">
            <label for="password">Password</label>

            <div class="password-input-wrapper">
              <input
                id="password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                placeholder="Create a password"
                autocomplete="new-password"
                minlength="12"
                maxlength="72"
                required
              />

              <button
                type="button"
                class="password-toggle"
                :aria-label="showPassword ? 'Hide password' : 'Show password'"
                :aria-pressed="showPassword"
                @click="showPassword = !showPassword"
              >
                <EyeOff v-if="showPassword" :size="19" />
                <Eye v-else :size="19" />
              </button>
            </div>
          </div>

          <div class="auth-field">
            <label for="confirmPassword">Confirm Password</label>

            <div class="password-input-wrapper">
              <input
                id="confirmPassword"
                v-model="confirmPassword"
                :type="showConfirmPassword ? 'text' : 'password'"
                placeholder="Confirm your password"
                autocomplete="new-password"
                minlength="12"
                maxlength="72"
                required
              />

              <button
                type="button"
                class="password-toggle"
                :aria-label="showConfirmPassword ? 'Hide password' : 'Show password'"
                :aria-pressed="showConfirmPassword"
                @click="showConfirmPassword = !showConfirmPassword"
              >
                <EyeOff v-if="showConfirmPassword" :size="19" />
                <Eye v-else :size="19" />
              </button>
            </div>
          </div>

          <div v-if="error" class="auth-error" role="alert">
            {{ error }}
          </div>

          <div v-if="success" class="auth-success" role="status">
            {{ success }}
          </div>

          <button
            type="submit"
            class="auth-submit"
            :disabled="loading"
          >
            <LoaderCircle
              v-if="loading"
              :size="18"
              class="auth-spinner"
            />

            {{ loading ? 'Creating account...' : 'Create Account' }}
          </button>

        </form>

        <p class="auth-switch">
          Already have an account?

          <RouterLink to="/login">
            Sign In
          </RouterLink>
        </p>

      </section>

      <p class="auth-footer">
        {{ BUSINESS_CONTACT.motto }}
      </p>

    </div>
  </main>
</template>

<style scoped>
.auth-page {
  min-height: 100vh;
  padding: 35px 20px;
  background: #f6f7f8;
}

.auth-container {
  width: min(100%, 450px);
  margin: 0 auto;
}

.auth-back {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  color: #14283f;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
}

.auth-brand {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 13px;
  margin: 45px 0 30px;
}

.auth-brand-symbol {
  display: grid;
  place-items: center;
  width: 52px;
  height: 48px;
  color: white;
  background: #14283f;
  font-weight: 800;
}

.auth-brand strong,
.auth-brand small {
  display: block;
}

.auth-brand strong {
  color: #14283f;
  font-size: 13px;
  letter-spacing: 1px;
}

.auth-brand small {
  margin-top: 5px;
  color: #8a929b;
  font-size: 9px;
  letter-spacing: 1px;
}

.auth-card {
  padding: 35px 38px;
  background: white;
  border: 1px solid #e8eaed;
}

.auth-icon {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  color: #b69a5c;
  background: #f7f4ed;
}

.auth-eyebrow {
  display: block;
  margin-top: 22px;
  color: #b69a5c;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 2px;
}

h1 {
  margin: 12px 0;
  color: #14283f;
  font-size: 32px;
}

.auth-description {
  color: #78818c;
  font-size: 14px;
  line-height: 1.7;
}

.auth-form {
  display: grid;
  gap: 17px;
  margin-top: 25px;
}

.auth-field {
  display: grid;
  gap: 8px;
}

.auth-field label {
  color: #14283f;
  font-size: 12px;
  font-weight: 700;
}

.auth-field input {
  box-sizing: border-box;
  width: 100%;
  min-height: 46px;
  padding: 0 13px;
  border: 1px solid #dfe3e7;
  outline: none;
  font: inherit;
  font-size: 13px;
}

.auth-field input:focus {
  border-color: #b69a5c;
}

.password-input-wrapper {
  position: relative;
  width: 100%;
}

.password-input-wrapper input {
  padding-right: 48px;
}

.password-toggle {
  position: absolute;
  top: 50%;
  right: 12px;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4px;
  border: 0;
  background: transparent;
  color: #78818c;
  cursor: pointer;
}

.password-toggle:focus-visible {
  outline: 2px solid #b69a5c;
  outline-offset: 3px;
}

.auth-submit {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  min-height: 50px;
  margin-top: 5px;
  border: 0;
  color: white;
  background: #14283f;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}

.auth-submit:hover {
  background: #b69a5c;
}

.auth-submit:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.auth-error,
.auth-success {
  padding: 13px;
  font-size: 13px;
  line-height: 1.6;
}

.auth-error {
  color: #a52a2a;
  background: #fff0f0;
}

.auth-success {
  color: #176b42;
  background: #edf8f1;
}

.auth-switch {
  margin-top: 23px;
  color: #78818c;
  font-size: 12px;
  text-align: center;
}

.auth-switch a {
  color: #14283f;
  font-weight: 800;
}

.auth-footer {
  margin-top: 25px;
  color: #8a929b;
  font-size: 11px;
  text-align: center;
}

.auth-spinner {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 480px) {
  .auth-card {
    padding: 27px 20px;
  }
}
</style>
