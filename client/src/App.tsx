import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import AuthLayout from './layouts/AuthLayout'
import DashboardLayout from './layouts/DashboardLayout'
import LandingPage from './pages/landing/LandingPage'
import LoginPage from './pages/landing/LoginPage'
import RegisterPage from './pages/landing/RegisterPage'
import LicenseKeyPage from './pages/landing/LicenseKeyPage'
import ForgotPasswordPage from './pages/landing/ForgotPasswordPage'
import ResetPasswordPage from './pages/landing/ResetPasswordPage'
import PricingPage from './pages/landing/PricingPage'
import CheckoutPage from './pages/landing/CheckoutPage'
import FAQPage from './pages/landing/FAQPage'
import HelpPage from './pages/landing/HelpPage'
import DashboardPage from './pages/dashboard/DashboardPage'
import TransactionsPage from './pages/dashboard/TransactionsPage'
import OrdersPage from './pages/dashboard/OrdersPage'
import InventoryPage from './pages/dashboard/InventoryPage'
import SuppliersPage from './pages/dashboard/SuppliersPage'
import CustomersPage from './pages/dashboard/CustomersPage'
import EmployeesPage from './pages/dashboard/EmployeesPage'
import AIInsightsPage from './pages/dashboard/AIInsightsPage'
import ReportsPage from './pages/dashboard/ReportsPage'
import CRMPage from './pages/dashboard/CRMPage'
import SupplyChainPage from './pages/dashboard/SupplyChainPage'
import APIAccessPage from './pages/dashboard/APIAccessPage'
import AuditLogsPage from './pages/dashboard/AuditLogsPage'
import AlertSystemPage from './pages/dashboard/AlertSystemPage'
import SettingsPage from './pages/dashboard/settings/SettingsPage'
import { useAuthStore } from './store/authStore'
import api from './services/api'
import { Wrench } from 'lucide-react'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((state) => state.token)
  const isHydrated = useAuthStore((state) => state.isHydrated)
  if (!isHydrated) return <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>
  if (!token) return <Navigate to="/login" replace />
  return <>{children}</>
}

function MaintenanceGate({ children }: { children: React.ReactNode }) {
  const [maintenance, setMaintenance] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/client/auth/public-settings')
      .then(res => {
        if (res.data?.maintenance === true) {
          setMaintenance({ enabled: true, message: res.data.message, endTime: res.data.endTime })
        } else {
          setMaintenance(res.data?.maintenance || null)
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>

  if (maintenance?.enabled) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-12 max-w-lg text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
            <Wrench size={40} className="text-amber-600 dark:text-amber-400" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">Under Maintenance</h1>
          <p className="text-gray-500 dark:text-gray-400 mb-2">{maintenance.message || 'We are currently performing scheduled maintenance.'}</p>
          {maintenance.endTime && (
            <p className="text-sm text-gray-400 dark:text-gray-500">
              Expected completion: {new Date(maintenance.endTime).toLocaleString()}
            </p>
          )}
          <p className="text-xs text-gray-400 mt-6">Please check back shortly. Thank you for your patience.</p>
        </div>
      </div>
    )
  }

  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
      <MaintenanceGate>
        <Routes>
          <Route path="/" element={<AuthLayout />}>
            <Route index element={<LandingPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="activate" element={<LicenseKeyPage />} />
            <Route path="forgot-password" element={<ForgotPasswordPage />} />
            <Route path="reset-password" element={<ResetPasswordPage />} />
            <Route path="pricing" element={<PricingPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="faq" element={<FAQPage />} />
            <Route path="help" element={<HelpPage />} />
          </Route>
          <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<DashboardPage />} />
            <Route path="transactions" element={<TransactionsPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="inventory" element={<InventoryPage />} />
            <Route path="suppliers" element={<SuppliersPage />} />
            <Route path="customers" element={<CustomersPage />} />
            <Route path="employees" element={<EmployeesPage />} />
            <Route path="ai-insights" element={<AIInsightsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="crm" element={<CRMPage />} />
            <Route path="supply-chain" element={<SupplyChainPage />} />
            <Route path="api-access" element={<APIAccessPage />} />
            <Route path="audit-logs" element={<AuditLogsPage />} />
            <Route path="alerts" element={<AlertSystemPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </MaintenanceGate>
    </BrowserRouter>
  )
}