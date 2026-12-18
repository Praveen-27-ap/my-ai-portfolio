import React, { Suspense, lazy } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AppProvider, Layout, useApp } from '@/components/shared'
import { Skeleton } from '@/components/ui/skeleton'
import { AuthProvider, RequireAuth } from '@/components/auth'
import Landing from '@/pages/Landing'
import Login from '@/pages/Login'
import './index.css'

const page = (f: () => Promise<{ default: React.ComponentType }>) => {
  const C = lazy(f)
  return <Suspense fallback={<Skeleton className="h-64" />}><C /></Suspense>
}
function Toasts() { return <Toaster richColors position="top-right" theme={useApp().dark ? 'dark' : 'light'} /> }

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/app" element={<RequireAuth><Layout /></RequireAuth>}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={page(() => import('@/pages/Dashboard'))} />
            <Route path="analyze" element={page(() => import('@/pages/Analyze'))} />
            <Route path="results/:id" element={page(() => import('@/pages/Results'))} />
            <Route path="improvements/:id?" element={page(() => import('@/pages/Improvements'))} />
            <Route path="builder" element={page(() => import('@/pages/Builder'))} />
            <Route path="tools" element={page(() => import('@/pages/Tools'))} />
            <Route path="roadmap" element={page(() => import('@/pages/Roadmap'))} />
            <Route path="compare" element={page(() => import('@/pages/Compare'))} />
            <Route path="mock" element={page(() => import('@/pages/Mock'))} />
            <Route path="career" element={page(() => import('@/pages/Career'))} />
            <Route path="tracker" element={page(() => import('@/pages/Tracker'))} />
            <Route path="history" element={page(() => import('@/pages/History'))} />
            <Route path="settings" element={page(() => import('@/pages/Settings'))} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toasts />
    </AppProvider>
    </AuthProvider>
  </React.StrictMode>,
)
