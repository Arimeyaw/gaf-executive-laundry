<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import {
  ArrowLeft,
  LockKeyhole,
  Eye,
  EyeOff,
  CheckCircle,
  LoaderCircle,
} from 'lucide-vue-next'

import {
  authService,
  getErrorMessage,
} from '../services/auth.service'

import { BUSINESS_CONTACT } from '../config/contact'

const route = useRoute()

const password = ref('')
const confirmPassword = ref('')

const showPassword = ref(false)
const showConfirmPassword = ref(false)

const loading = ref(false)
const success = ref(false)
const error = ref('')

const token = computed(() => {
  const value = route.query.token

  return typeof value === 'string' ? value : ''
})

const submitReset = async () => {
  error.value = ''

  if (!token.value) {
    error.value = 'Invalid password reset link.'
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

  loading.value = true

  try {
    await authService.resetPassword(
      token.value,
      password.value,
    )

    success.value = true

    password.value = ''
    confirmPassword.value = ''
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

      <RouterLink to="/login" class="auth-back">
        <ArrowLeft :size="17" />
        Back to Login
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
          <LockKeyhole :size="25" />
        </div>

        <span class="auth-eyebrow">
          ACCOUNT SECURITY
        </span>

        <template v-if="!success">

          <h1>Create new password.</h1>

          <p class="auth-description">
            Choose a new password for your GAF Executive Laundry account.
          </p>

          <form class="auth-form" @submit.prevent="submitReset">

            <div class="auth-field">

              <label for="password">
                New Password
              </label>

              <div class="password-input-wrapper">

                <input
                  id="password"
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  placeholder="Enter your new password"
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

              <label for="confirmPassword">
                Confirm New Password
              </label>

              <div class="password-input-wrapper">

                <input
                  id="confirmPassword"
                  v-model="confirmPassword"
                  :type="showConfirmPassword ? 'text' : 'password'"
                  placeholder="Confirm your new password"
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

              {{ loading ? 'Updating...' : 'Reset Password' }}
            </button>

          </form>

        </template>

        <template v-else>

          <h1>Password updated.</h1>

          <div class="auth-success">
            <CheckCircle :size="20" />

            <span>
              Your password has been changed successfully.
              You can now sign in using your new password.
            </span>
          </div>

          <RouterLink to="/login" class="auth-submit login-link">
            Continue to Login
          </RouterLink>

        </template>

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
  font-size: 30px;
}

.auth-description {
  color: #78818c;
  font-size: 14px;
  line-height: 1.7;
}

.auth-form {
  display: grid;
  gap: 20px;
  margin-top: 28px;
}

.auth-field {
  display: grid;
  gap: 9px;
}

.auth-field label {
  color: #14283f;
  font-size: 13px;
  font-weight: 600;
}

.password-input-wrapper {
  position: relative;
  width: 100%;
}

.password-input-wrapper input {
  box-sizing: border-box;
  width: 100%;
  height: 49px;
  padding: 0 48px 0 14px;
  border: 1px solid #dfe3e8;
  outline: none;
  font-size: 13px;
}

.password-input-wrapper input:focus {
  border-color: #b69a5c;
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
  min-height: 49px;
  border: none;
  background: #14283f;
  color: white;
  font-weight: 700;
  cursor: pointer;
  text-decoration: none;
}

.auth-submit:hover {
  background: #b69a5c;
}

.auth-submit:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.auth-error {
  padding: 13px;
  color: #a52a2a;
  background: #fff0f0;
  font-size: 13px;
  line-height: 1.6;
}

.auth-success {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 15px;
  margin: 22px 0;
  color: #176b42;
  background: #edf8f1;
  font-size: 13px;
  line-height: 1.7;
}

.auth-footer {
  margin-top: 30px;
  text-align: center;
  color: #9299a1;
  font-size: 11px;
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
  .auth-page {
    padding: 25px 15px;
  }

  .auth-card {
    padding: 28px 22px;
  }

  .auth-brand {
    margin-top: 35px;
  }
}
</style>
