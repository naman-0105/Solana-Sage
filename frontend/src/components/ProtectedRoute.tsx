import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { BrandLogo } from './BrandLogo'
import type { ReactNode } from 'react'

interface ProtectedRouteProps {
  children: ReactNode
  allowIncompleteOnboarding?: boolean
}

export const ProtectedRoute = ({
  children,
  allowIncompleteOnboarding = false,
}: ProtectedRouteProps) => {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] flex flex-col items-center justify-center gap-3">
        <BrandLogo size="md" />
        <p className="text-xs text-zinc-500">Loading your workspace...</p>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  const needsOnboarding = user.hasCompletedOnboarding === false

  if (needsOnboarding && !allowIncompleteOnboarding) {
    return <Navigate to="/onboarding/availability" replace />
  }

  if (!needsOnboarding && location.pathname === '/onboarding/availability') {
    return <Navigate to="/events" replace />
  }

  return <>{children}</>
}
