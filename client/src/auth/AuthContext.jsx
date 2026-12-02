import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { apiGet, apiPost } from '../api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    try {
      const payload = await apiGet('/auth/me')
      setUser(payload.user)
    } catch (error) {
      if (error.message !== 'Authentication required.') {
        console.error(error)
      }
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  const login = useCallback(async (email, password) => {
    const payload = await apiPost('/auth/login', { email, password })
    setUser(payload.user)
    return payload.user
  }, [])

  const logout = useCallback(async () => {
    await apiPost('/auth/logout', {})
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, loading, login, logout, refreshUser }), [
    user, loading, login, logout, refreshUser,
  ])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider.')
  return context
}
