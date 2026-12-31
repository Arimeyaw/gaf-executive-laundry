import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import {
  authService,
  type AuthUser,
  type LoginPayload,
  type RegisterPayload,
} from '../services/auth.service'

const TOKEN_KEY = 'gaf_access_token'
const USER_KEY = 'gaf_auth_user'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(sessionStorage.getItem(TOKEN_KEY) || '')
  let savedUser: AuthUser | null = null
  try {
    const rawUser = sessionStorage.getItem(USER_KEY)
    savedUser = rawUser ? JSON.parse(rawUser) as AuthUser : null
  } catch {
    sessionStorage.removeItem(USER_KEY)
  }
  const user = ref<AuthUser | null>(savedUser)

  const loading = ref(false)

  const isAuthenticated = computed(() => Boolean(token.value))

  async function login(payload: LoginPayload) {
    loading.value = true

    try {
      const response = await authService.login(payload)

      token.value = response.accessToken
      user.value = response.user

      sessionStorage.setItem(TOKEN_KEY, response.accessToken)
      sessionStorage.setItem(
        USER_KEY,
        JSON.stringify(response.user),
      )

      return response
    } finally {
      loading.value = false
    }
  }

  async function register(payload: RegisterPayload) {
    loading.value = true

    try {
      return await authService.register(payload)
    } finally {
      loading.value = false
    }
  }

  async function restoreSession() {
    if (!token.value) {
      return false
    }

    try {
      const profile = await authService.getProfile()

      const profileId = profile.id;

      user.value = {
        ...user.value,
        ...profile,
        id: String(profileId ?? user.value?.id ?? ''),
        email: String(profile.email ?? user.value?.email ?? ''),
        role: String(profile.role ?? user.value?.role ?? 'CUSTOMER'),
      } as AuthUser

      sessionStorage.setItem(
        USER_KEY,
        JSON.stringify(user.value),
      )

      return true
    } catch {
      logout()
      return false
    }
  }

  function logout() {
    token.value = ''
    user.value = null

    sessionStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(USER_KEY)
  }

  return {
    token,
    user,
    loading,
    isAuthenticated,
    login,
    register,
    restoreSession,
    logout,
  }
})
