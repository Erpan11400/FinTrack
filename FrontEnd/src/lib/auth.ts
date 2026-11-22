import api, { type ApiResponse } from './api'

export const DEFAULT_AUTOLOCK_MINUTES = 15

export interface AuthSessionData {
  authenticated?: boolean
  auto_lock_timeout_minutes?: number
  timeoutMinutes?: number
  isDefaultPassword?: boolean
}

export async function checkAuthStatusApi(): Promise<ApiResponse<AuthSessionData>> {
  return await api.get<AuthSessionData>('/system/auth/me')
}

export async function loginApi(password: string): Promise<ApiResponse<AuthSessionData>> {
  return await api.post<AuthSessionData>('/system/auth/login', { password })
}

export async function logoutApi(): Promise<ApiResponse<unknown>> {
  return await api.post<unknown>('/system/auth/logout')
}

export async function changeMasterPasswordApi(
  currentPassword: string,
  newPassword: string,
): Promise<ApiResponse<unknown>> {
  return await api.put<unknown>('/system/password', {
    currentPassword,
    newPassword,
  })
}

export async function updateAutoLockApi(
  auto_lock_timeout_minutes: number,
): Promise<ApiResponse<{ auto_lock_timeout_minutes?: number; timeoutMinutes?: number }>> {
  return await api.patch<{ auto_lock_timeout_minutes?: number; timeoutMinutes?: number }>(
    '/system/auto-lock',
    {
      auto_lock_timeout_minutes,
    },
  )
}
