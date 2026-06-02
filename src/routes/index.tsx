import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import ProtectedRoute from './ProtectedRoute'
import AdminLayout from '@/layouts/AdminLayout'
import LoginPage from '@/pages/auth/LoginPage'
import UnauthorizedPage from '@/pages/auth/UnauthorizedPage'
import { PageLoader } from '@/components/ui/Spinner'

// Lazy load admin pages so the initial bundle is much smaller.
// Each page is fetched as a separate chunk on demand.
const DashboardPage    = lazy(() => import('@/pages/dashboard/DashboardPage'))
const UsersPage        = lazy(() => import('@/pages/users/UsersPage'))
const CategoriesPage   = lazy(() => import('@/pages/categories/CategoriesPage'))
const QuizzesPage      = lazy(() => import('@/pages/quizzes/QuizzesPage'))
const CountriesPage    = lazy(() => import('@/pages/countries/CountriesPage'))
const ProgressionPage  = lazy(() => import('@/pages/dashboard/ProgressionPage'))
const LeaderboardPage  = lazy(() => import('@/pages/leaderboard/LeaderboardPage'))
const SettingsPage     = lazy(() => import('@/pages/settings/SettingsPage'))
const NotFoundPage     = lazy(() => import('@/pages/NotFoundPage'))

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Persistent admin shell — Sidebar/Topbar stay mounted, only the
          <Outlet /> content (and its Suspense fallback) swaps per page. */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AdminLayout />}>
          <Route path="/dashboard"    element={<DashboardPage />} />
          <Route path="/users"        element={<UsersPage />} />
          <Route path="/categories"   element={<CategoriesPage />} />
          <Route path="/quizzes"      element={<QuizzesPage />} />
          <Route path="/countries"    element={<CountriesPage />} />
          <Route path="/progression"  element={<ProgressionPage />} />
          <Route path="/leaderboard"  element={<LeaderboardPage />} />
          <Route path="/settings"     element={<SettingsPage />} />
        </Route>
      </Route>

      {/* 404 — custom page instead of silent redirect */}
      <Route path="*" element={<Suspense fallback={<PageLoader />}><NotFoundPage /></Suspense>} />
    </Routes>
  )
}
