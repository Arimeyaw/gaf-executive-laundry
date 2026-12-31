<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'

import {
  ArrowLeft,
  Mail,
  CheckCircle,
  LoaderCircle,
} from 'lucide-vue-next'

import { authService, getErrorMessage } from '../services/auth.service'
import { BUSINESS_CONTACT } from '../config/contact'

const email = ref('')
const loading = ref(false)
const success = ref('')
const error = ref('')

const submitRequest = async () => {
  success.value = ''
  error.value = ''

  if (!email.value.trim()) {
    error.value = 'Please enter your email address.'
    return
  }

  loading.value = true

  try {
    const response = await authService.forgotPassword(
      email.value.trim().toLowerCase(),
    )

    success.value = response.message ||
      'If an account exists with this email, password reset instructions will be sent.'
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
          <Mail :size="25" />
        </div>

        <span class="auth-eyebrow">
          ACCOUNT RECOVERY
        </span>

        <h1>Forgot password?</h1>

        <p class="auth-description">
          Enter your registered email address and we will send you
          instructions to reset your password.
        </p>

        <form class="auth-form" @submit.prevent="submitRequest">

          <div class="auth-field">
            <label for="email">Email Address</label>

            <input
              id="email"
              v-model="email"
              type="email"
              placeholder="Enter your email address"
              autocomplete="email"
              required
            />
          </div>

          <div v-if="success" class="auth-success" role="status">
            <CheckCircle :size="19" />
            <span>{{ success }}</span>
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

            {{ loading ? 'Sending...' : 'Send Reset Instructions' }}
          </button>

        </form>

        <p class="auth-switch">
          Remember your password?

          <RouterLink to="/login">
            Sign in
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
  font-size: 30px;
}

.auth-description {
  color: #78818c;
  font-size: 14px;
  line-height: 1.7;
}

.auth-form {
  display: grid;
  gap: 17px;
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

.auth-field input {
  box-sizing: border-box;
  width: 100%;
  height: 49px;
  padding: 0 14px;
  border: 1px solid #dfe3e8;
  outline: none;
  font-size: 13px;
}

.auth-field input:focus {
  border-color: #b69a5c;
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
}

.auth-submit:hover {
  background: #b69a5c;
}

.auth-submit:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.auth-success,
.auth-error {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 13px;
  font-size: 13px;
  line-height: 1.6;
}

.auth-success {
  color: #176b42;
  background: #edf8f1;
}

.auth-error {
  color: #a52a2a;
  background: #fff0f0;
}

.auth-switch {
  margin-top: 28px;
  text-align: center;
  color: #78818c;
  font-size: 13px;
}

.auth-switch a {
  color: #b69a5c;
  font-weight: 700;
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
