import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import AppRoutes from '@/routes'
import OfflineBanner from '@/components/OfflineBanner'
import { useTheme } from '@/hooks/useTheme'
import { useKeepBackendAlive } from '@/hooks/useKeepBackendAlive'
import { useAuthStore } from '@/store/authStore'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      // Data considered fresh for 5 min — avoids refetching on every page visit
      staleTime: 5 * 60 * 1000,
      // Keep cached data for 30 min before garbage collection
      gcTime: 30 * 60 * 1000,
    },
  },
})

function AppShell() {
  // Apply dark/light class on <html> based on UI store
  useTheme()
  // Keep Render free-tier backend warm while the admin tab is open
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  useKeepBackendAlive(isAuthenticated)
  return (
    <>
      <OfflineBanner />
      <AppRoutes />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#111827',
            color: '#f3f4f6',
            border: '1px solid #1f2937',
            borderRadius: '10px',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#10b981', secondary: '#111827' } },
          error: { iconTheme: { primary: '#ef4444', secondary: '#111827' } },
        }}
      />
    </>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
