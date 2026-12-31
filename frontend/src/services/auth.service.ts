import api from '../api/axios'

export interface RegisterPayload {
  firstName: string
  lastName: string
  email: string
  phone?: string
  password: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface AuthUser {
  id: string
  firstName?: string
  lastName?: string
  email: string
  phone?: string
  role: string
  isActive?: boolean
  emailVerified?: boolean
}

export interface LoginResponse {
  message: string
  accessToken: string
  user: AuthUser
}

export interface RegisterResponse {
  message: string
  user: AuthUser
}

export const authService = {
  async register(payload: RegisterPayload) {
    const response = await api.post<RegisterResponse>(
      "/auth/register",
      payload,
    );

    return response.data;
  },

  async login(payload: LoginPayload) {
    const response = await api.post<LoginResponse>("/auth/login", payload);

    return response.data;
  },

  async getProfile() {
    const response = await api.get<{
      message: string;
      user: AuthUser;
    }>("/users/me");

    return response.data.user;
  },

  async forgotPassword(email: string) {
    const response = await api.post("/auth/forgot-password", {
      email,
    });

    return response.data;
  },

  async resetPassword(token: string, newPassword: string) {
    const response = await api.post("/auth/reset-password", {
      token,
      newPassword,
    });

    return response.data;
  },
};

export function getErrorMessage(error: unknown): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error
  ) {
    const axiosError = error as {
      response?: {
        data?: {
          message?: string | string[]
        }
      }
    }

    const message = axiosError.response?.data?.message

    if (Array.isArray(message)) {
      return message.join(', ')
    }

    if (typeof message === 'string') {
      return message
    }
  }

  return 'Something went wrong. Please try again.'
}
