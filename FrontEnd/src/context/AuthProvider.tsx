import { useState, useCallback, useEffect, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthContext } from './AuthContext'
import { setUnauthorizedHandler } from '../lib/api'
import {
  DEFAULT_AUTOLOCK_MINUTES,
  changeMasterPasswordApi,
  checkAuthStatusApi,
  loginApi,
  logoutApi,
  updateAutoLockApi,
} from '../lib/auth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [isDefaultPassword, setIsDefaultPassword] = useState<boolean>(false)
  const [autoLockMinutes, setAutoLockMinutesState] = useState<number>(DEFAULT_AUTOLOCK_MINUTES)
  const navigate = useNavigate()

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setIsAuthenticated(false)
      if (window.location.pathname !== '/login') {
        navigate('/login', { replace: true })
      }
    })

    return () => {
      setUnauthorizedHandler(null)
    }
  }, [navigate])

  useEffect(() => {
    let isMounted = true

    const checkSession = async () => {
      try {
        const res = await checkAuthStatusApi()
        if (!isMounted) return

        const minutes =
          res.data?.auto_lock_timeout_minutes ??
          res.data?.timeoutMinutes ??
          DEFAULT_AUTOLOCK_MINUTES

        setIsAuthenticated(true)
        setAutoLockMinutesState(minutes)
        if (typeof res.data?.isDefaultPassword === 'boolean') {
          setIsDefaultPassword(res.data.isDefaultPassword)
        }
      } catch {
        if (!isMounted) return
        setIsAuthenticated(false)
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    checkSession()

    return () => {
      isMounted = false
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await logoutApi()
    } catch {
      // Abaikan jika token sudah expired di server
    } finally {
      setIsAuthenticated(false)
      navigate('/login', { replace: true })
    }
  }, [navigate])

  const login = useCallback(async (password: string) => {
    try {
      const res = await loginApi(password)
      const minutes =
        res.data?.auto_lock_timeout_minutes ??
        res.data?.timeoutMinutes ??
        DEFAULT_AUTOLOCK_MINUTES

      setAutoLockMinutesState(minutes)
      if (typeof res.data?.isDefaultPassword === 'boolean') {
        setIsDefaultPassword(res.data.isDefaultPassword)
      } else {
        setIsDefaultPassword(password === 'admin123')
      }
      setIsAuthenticated(true)
      return true
    } catch {
      return false
    }
  }, [])

  const handleChangePassword = useCallback(async (currentPass: string, newPass: string) => {
    try {
      const res = await changeMasterPasswordApi(currentPass, newPass)
      setIsDefaultPassword(newPass === 'admin123')
      return {
        success: true,
        message: res.message || 'Master password berhasil diperbarui',
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal mengubah master password'
      return {
        success: false,
        message: msg,
      }
    }
  }, [])

  const handleUpdateAutoLock = useCallback(async (minutes: number) => {
    try {
      const res = await updateAutoLockApi(minutes)
      const updatedMinutes =
        res.data?.auto_lock_timeout_minutes ??
        res.data?.timeoutMinutes ??
        minutes
      setAutoLockMinutesState(updatedMinutes)
      return {
        success: true,
        message: res.message || `Durasi auto-lock berhasil diperbarui menjadi ${updatedMinutes} menit`,
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal memperbarui durasi auto-lock'
      return {
        success: false,
        message: msg,
      }
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        isLoading,
        isDefaultPassword,
        login,
        logout,
        changePassword: handleChangePassword,
        autoLockMinutes,
        updateAutoLockMinutes: handleUpdateAutoLock,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
