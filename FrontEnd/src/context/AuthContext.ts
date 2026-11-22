import { createContext } from 'react'

export interface AuthContextValue {
  isAuthenticated: boolean
  isLoading: boolean
  isDefaultPassword: boolean
  login: (password: string) => Promise<boolean>
  logout: () => Promise<void>
  changePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<{ success: boolean; message?: string }>
  autoLockMinutes: number
  updateAutoLockMinutes: (
    minutes: number,
  ) => Promise<{ success: boolean; message?: string }>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
