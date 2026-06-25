import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { authService } from '../../services/authService'
import Button from '../../components/common/Button'
import Input from '../../components/common/Input'
import api from '../../services/api'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [loading, setLoading] = useState(false)
  const [forgotKeyOpen, setForgotKeyOpen] = useState(false)
  const [contactInfo, setContactInfo] = useState({ email: 'support@supplysense.com', phone: '+254 700 000 000' })
  const token = useAuthStore((state) => state.token)
  const setAuth = useAuthStore((state) => state.setAuth)
  const navigate = useNavigate()

  useEffect(() => {
    if (token) navigate('/dashboard', { replace: true })
    const savedEmail = localStorage.getItem('ss-remember-email')
    if (savedEmail) { setEmail(savedEmail); setRememberMe(true) }
    api.get('/client/auth/public-settings').then(res => {
      const g = res.data?.general
      if (g?.email || g?.phone) setContactInfo({ email: g.email || 'support@supplysense.com', phone: g.phone || '+254 700 000 000' })
    }).catch(() => {})
  }, [token])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) { toast.error('Email and password are required'); return }

    setLoading(true)
    try {
      const res = await authService.login(email, password)
      setAuth(res.token, res.user, res.organization)
      if (rememberMe) localStorage.setItem('ss-remember-email', email)
      else localStorage.removeItem('ss-remember-email')
      toast.success('Welcome back!')
      navigate('/dashboard')
    } catch (err: any) {
      const data = err?.response?.data
      
      if (data?.requireActivation) {
        toast.error('Device not activated. Please activate your license first.')
        navigate('/activate')
      } else if (data?.pendingApproval) {
        toast(data?.message || 'Your application is under review.', { icon: '⏳', duration: 6000 })
      } else {
        toast.error(data?.message || 'Invalid email or password.')
      }
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4">
      <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-md w-full max-w-md">
        <div className="text-center mb-6">
          <span className="text-4xl">📊</span>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mt-2">Sign in to SupplySense</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">AI-powered supply chain intelligence</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
            <Input type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Password</label>
            <Input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="w-4 h-4 rounded text-primary-600" />
              <span className="text-sm text-gray-500 dark:text-gray-400">Remember me</span>
            </label>
            <Link to="/forgot-password" className="text-sm text-gray-400 hover:text-primary-600">Forgot password?</Link>
          </div>

          <Button type="submit" loading={loading} className="w-full">Sign In</Button>
        </form>

        <div className="mt-6 text-center space-y-2 text-sm">
          <p className="text-gray-500 dark:text-gray-400">Don't have an account? <Link to="/pricing" className="text-primary-600 hover:underline font-medium">Get Started</Link></p>
          <button onClick={() => setForgotKeyOpen(true)} className="text-gray-400 hover:text-primary-600 block mx-auto">Forgot your license key?</button>
          <Link to="/" className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 block">← Back to Home</Link>
        </div>
      </div>

      {forgotKeyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setForgotKeyOpen(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-sm p-6 text-center" onClick={e => e.stopPropagation()}>
            <div className="text-4xl mb-3">🔑</div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Forgot Your License Key?</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Contact our support team and we'll help you recover it.</p>
            <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 mb-4 text-sm text-left space-y-1">
              <p><strong>Email:</strong> {contactInfo.email}</p>
              <p><strong>Phone:</strong> {contactInfo.phone}</p>
              <p className="text-xs text-gray-500 mt-2">Include your company name and registered email.</p>
            </div>
            <Button onClick={() => setForgotKeyOpen(false)} className="w-full">Got It</Button>
          </div>
        </div>
      )}
    </div>
  )
}