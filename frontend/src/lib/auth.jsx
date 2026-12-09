import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import i18n from '../i18n'
import { api, hasSession, post, setTokens } from './api'

// La langue préférée du compte prime sur la détection navigateur/stockage.
function applyLanguage(user) {
  const lang = user?.language
  if (lang && ['fr', 'en'].includes(lang) && i18n.language !== lang) i18n.changeLanguage(lang)
}

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(hasSession())

  const refreshUser = useCallback(
    () =>
      api('/me/')
        .then((u) => {
          applyLanguage(u)
          setUser(u)
        })
        .catch(() => setUser(null)),
    [],
  )

  useEffect(() => {
    if (hasSession()) refreshUser().finally(() => setLoading(false))
    const onExpired = () => setUser(null)
    window.addEventListener('session-expired', onExpired)
    return () => window.removeEventListener('session-expired', onExpired)
  }, [refreshUser])

  const value = useMemo(() => {
    const open = (data) => {
      setTokens({ access: data.access, refresh: data.refresh })
      applyLanguage(data.user)
      setUser(data.user)
      return data.user
    }
    return {
      user,
      loading,
      setUser,
      refreshUser,
      login: (identifier, password) => post('/auth/login/', { identifier, password }).then(open),
      register: (values) => post('/auth/register/', values).then(open),
      logout: () => {
        setTokens(null)
        setUser(null)
      },
    }
  }, [user, loading, refreshUser])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)

export const homeFor = (user) => ({ ARTISAN: '/artisan', ADMIN: '/admin' })[user?.role] || '/'
