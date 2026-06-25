import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { authService } from '../../services/authService'
import { useDeviceCheck } from '../../hooks/useDeviceCheck'
import Button from '../../components/common/Button'
import Input from '../../components/common/Input'
import api from '../../services/api'
import { Shield, ArrowRight } from 'lucide-react'
import toast from 'react-hot-toast'

export default function LicenseKeyPage() {
  const [licenseKey, setLicenseKey] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [companyName, setCompanyName] = useState('')
  const [forgotKeyOpen, setForgotKeyOpen] = useState(false)
  const [contactInfo, setContactInfo] = useState({ email: 'support@supplysense.com', phone: '+254 700 000 000' })
  const navigate = useNavigate()
  const { activateDevice } = useDeviceCheck()

  useEffect(() => {
    api.get('/client/auth/public-settings').then(res => {
      const g = res.data?.general
      if (g?.email || g?.phone) setContactInfo({ email: g.email || 'support@supplysense.com', phone: g.phone || '+254 700 000 000' })
    }).catch(() => {})
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!licenseKey) { toast.error('License key is required'); return }

    const deviceId = activateDevice(licenseKey)
    setLoading(true)
    try {
      const res = await authService.activateLicense(licenseKey, deviceId)
      setCompanyName(res?.organizationName || 'Your Company')
      setSuccess(true)
      setTimeout(() => navigate('/login', { replace: true }), 2000)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Activation failed')
    } finally { setLoading(false) }
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4">
        <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-md w-full max-w-md text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-100 dark:bg-emerald-900 flex items-center justify-center">
            <Shield size={32} className="text-emerald-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Activated Successfully!</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-1">License key verified for</p>
          <p className="text-lg font-semibold text-primary-600 mb-4">{companyName}</p>
          <p className="text-sm text-gray-400">Redirecting to login <ArrowRight size={14} className="inline" /></p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4">
      <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-md w-full max-w-md">
        <div className="text-center mb-6">
          <div className="text-5xl mb-3">🔐</div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Activate Your Device</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Enter your license key to activate this device.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">License Key</label>
            <Input value={licenseKey} onChange={(e) => setLicenseKey(e.target.value.toUpperCase())} placeholder="SSS-XXXX-XXXX-XXXX" className="text-center tracking-widest" required />
          </div>
          <Button type="submit" loading={loading} className="w-full">Activate</Button>
        </form>

        <div className="mt-6 text-center space-y-2 text-sm">
          <button onClick={() => setForgotKeyOpen(true)} className="text-gray-400 hover:text-primary-600 block mx-auto">Forgot your license key?</button>
          <p className="text-gray-500 dark:text-gray-400">Don't have an account? <Link to="/pricing" className="text-primary-600 hover:underline font-medium">Get Started</Link></p>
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