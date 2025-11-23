import { createFileRoute, redirect } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { useAuthStore } from '@/stores/auth-store'
import { apiService } from '@/lib/api-service'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ location }) => {
    const { auth } = useAuthStore.getState()
    const token = localStorage.getItem('accessToken') || auth.accessToken

    if (!token || token === 'undefined' || token === '') {
      throw redirect({
        to: '/sign-in',
        search: {
          redirect: location.href,
        },
      })
    }

    // Fetch user profile if not already loaded
    if (!auth.user && token) {
      try {
        const profile = await apiService.getProfile()
        if (profile) {
          auth.setUser({
            id: profile.id,
            email: profile.email,
            firstName: profile.firstName,
            lastName: profile.lastName,
            role: profile.role,
            isActive: profile.isActive,
          })
        }
      } catch (error) {
        // If profile fetch fails, user might not be authenticated
        // Don't redirect here, let the component handle it
        console.error('Failed to fetch user profile:', error)
      }
    }
  },
  component: AuthenticatedLayout,
})
