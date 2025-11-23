import { create } from 'zustand'
import { getCookie, setCookie, removeCookie } from '@/lib/cookies'

const ACCESS_TOKEN = 'thisisjustarandomstring'
const REFRESH_TOKEN = 'refresh_token'

interface AuthUser {
  id?: string
  accountNo?: string
  email: string
  firstName?: string
  lastName?: string
  role?: string[]
  exp?: number
  isActive?: boolean
}

interface AuthState {
  auth: {
    user: AuthUser | null
    setUser: (user: AuthUser | null) => void
    accessToken: string
    refreshToken: string
    setAccessToken: (accessToken: string) => void
    setRefreshToken: (refreshToken: string) => void
    resetAccessToken: () => void
    reset: () => void
  }
}

export const useAuthStore = create<AuthState>()((set) => {
  const cookieState = getCookie(ACCESS_TOKEN)
  const refreshCookieState = getCookie(REFRESH_TOKEN)
  const initToken = cookieState ? JSON.parse(cookieState) : ''
  const initRefreshToken = refreshCookieState ? JSON.parse(refreshCookieState) : ''
  
  // Also check localStorage for tokens
  const localToken = localStorage.getItem('accessToken') || initToken
  const localRefreshToken = localStorage.getItem('refreshToken') || initRefreshToken

  return {
    auth: {
      user: null,
      setUser: (user) =>
        set((state) => ({ ...state, auth: { ...state.auth, user } })),
      accessToken: localToken,
      refreshToken: localRefreshToken,
      setAccessToken: (accessToken) =>
        set((state) => {
          setCookie(ACCESS_TOKEN, JSON.stringify(accessToken))
          localStorage.setItem('accessToken', accessToken)
          return { ...state, auth: { ...state.auth, accessToken } }
        }),
      setRefreshToken: (refreshToken) =>
        set((state) => {
          setCookie(REFRESH_TOKEN, JSON.stringify(refreshToken))
          localStorage.setItem('refreshToken', refreshToken)
          return { ...state, auth: { ...state.auth, refreshToken } }
        }),
      resetAccessToken: () =>
        set((state) => {
          removeCookie(ACCESS_TOKEN)
          localStorage.removeItem('accessToken')
          return { ...state, auth: { ...state.auth, accessToken: '' } }
        }),
      reset: () =>
        set((state) => {
          removeCookie(ACCESS_TOKEN)
          removeCookie(REFRESH_TOKEN)
          localStorage.removeItem('accessToken')
          localStorage.removeItem('refreshToken')
          return {
            ...state,
            auth: { ...state.auth, user: null, accessToken: '', refreshToken: '' },
          }
        }),
    },
  }
})
