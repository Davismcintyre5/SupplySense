import { useState, useEffect } from 'react'
import { adminSettingsService } from '../../services/adminSettingsService'
import Input from '../common/Input'
import Button from '../common/Button'
import toast from 'react-hot-toast'
import { Mail, Send, MessageSquare, Check } from 'lucide-react'

export default function EmailConfigTab() {
  const [config, setConfig] = useState({
    provider: 'brevo',
    brevoSenderEmail: '',
    brevoSenderName: '',
    hdmFromEmail: '',
    hdmFromName: '',
    smsEnabled: false,
    smsProvider: 'brevo',
    smsSenderName: 'SupplySense'
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await adminSettingsService.getSystemSettings()
        if (res?.emailConfig) {
          setConfig(prev => ({
            ...prev,
            provider: res.emailConfig.provider || 'brevo',
            brevoSenderEmail: res.emailConfig.brevoSenderEmail || '',
            brevoSenderName: res.emailConfig.brevoSenderName || '',
            hdmFromEmail: res.emailConfig.hdmFromEmail || '',
            hdmFromName: res.emailConfig.hdmFromName || '',
            smsEnabled: res.emailConfig.smsEnabled || false,
            smsProvider: res.emailConfig.smsProvider || 'brevo',
            smsSenderName: res.emailConfig.smsSenderName || 'SupplySense'
          }))
        }
      } catch (err) { toast.error('Failed to load') }
      finally { setLoading(false) }
    }
    fetch()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      await adminSettingsService.updateSystemSettings({ emailConfig: config })
      toast.success('Email & SMS configuration saved')
    } catch (err) { toast.error('Failed to save') }
    finally { setSaving(false) }
  }

  const handleTestEmail = async () => {
    setTesting(true)
    try {
      await adminSettingsService.testEmailConfig()
      toast.success('Test email sent')
    } catch (err) { toast.error('Test failed') }
    finally { setTesting(false) }
  }

  if (loading) return <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 max-w-2xl space-y-6">
      <div className="flex items-center gap-3 pb-4 border-b border-gray-200 dark:border-gray-700">
        <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg"><Mail size={24} className="text-blue-600" /></div>
        <div><h3 className="font-semibold text-gray-700 dark:text-gray-200">Email & SMS Configuration</h3><p className="text-xs text-gray-500">Configure how emails and SMS are sent from the system</p></div>
      </div>

      {/* Email Provider */}
      <div>
        <h3 className="font-semibold text-gray-700 dark:text-gray-200 mb-3 flex items-center gap-2"><Send size={18} /> Email Provider</h3>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => setConfig({ ...config, provider: 'brevo' })}
            className={`p-4 rounded-xl border-2 text-left transition-all ${config.provider === 'brevo' ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' : 'border-gray-200 dark:border-gray-700'}`}>
            <p className="font-semibold text-gray-900 dark:text-gray-100">Brevo</p>
            <p className="text-xs text-gray-500 mt-1">Sendinblue email API</p>
          </button>
          <button onClick={() => setConfig({ ...config, provider: 'hdm_bridge' })}
            className={`p-4 rounded-xl border-2 text-left transition-all ${config.provider === 'hdm_bridge' ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' : 'border-gray-200 dark:border-gray-700'}`}>
            <p className="font-semibold text-gray-900 dark:text-gray-100">HDM Bridge</p>
            <p className="text-xs text-gray-500 mt-1">Custom email bridge API</p>
          </button>
        </div>
      </div>

      {/* Sender Info — always shown */}
      <div className="space-y-3">
        <h3 className="font-semibold text-gray-700 dark:text-gray-200">Sender Information</h3>
        <Input label="Sender Email" type="email" placeholder="noreply@supplysense.com"
          value={config.provider === 'hdm_bridge' ? config.hdmFromEmail : config.brevoSenderEmail}
          onChange={(e) => config.provider === 'hdm_bridge'
            ? setConfig({ ...config, hdmFromEmail: e.target.value })
            : setConfig({ ...config, brevoSenderEmail: e.target.value })} />
        <Input label="Sender Name" placeholder="SupplySense"
          value={config.provider === 'hdm_bridge' ? config.hdmFromName : config.brevoSenderName}
          onChange={(e) => config.provider === 'hdm_bridge'
            ? setConfig({ ...config, hdmFromName: e.target.value })
            : setConfig({ ...config, brevoSenderName: e.target.value })} />
      </div>

      <div className="flex gap-3">
        <Button variant="secondary" onClick={handleTestEmail} loading={testing} className="flex-1">
          <Send size={14} className="mr-2" /> Send Test Email
        </Button>
      </div>

      {/* SMS Configuration */}
      <div className="border-t border-gray-200 dark:border-gray-700 pt-6 space-y-4">
        <h3 className="font-semibold text-gray-700 dark:text-gray-200 flex items-center gap-2"><MessageSquare size={18} /> SMS Configuration</h3>

        <label className="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" checked={config.smsEnabled}
            onChange={() => setConfig({ ...config, smsEnabled: !config.smsEnabled })}
            className="w-4 h-4 rounded text-primary-600" />
          <div><p className="text-sm font-medium text-gray-700 dark:text-gray-200">Enable SMS Notifications</p><p className="text-xs text-gray-500">Send alerts and notifications via SMS</p></div>
        </label>

        {config.smsEnabled && (
          <div className="space-y-3 ml-7">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">SMS Provider</label>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => setConfig({ ...config, smsProvider: 'brevo' })}
                  className={`p-3 rounded-xl border-2 text-sm font-medium transition-all ${config.smsProvider === 'brevo' ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' : 'border-gray-200 dark:border-gray-700'}`}>Brevo SMS</button>
                <button onClick={() => setConfig({ ...config, smsProvider: 'hdm_bridge' })}
                  className={`p-3 rounded-xl border-2 text-sm font-medium transition-all ${config.smsProvider === 'hdm_bridge' ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' : 'border-gray-200 dark:border-gray-700'}`}>HDM Bridge</button>
              </div>
            </div>
            <Input label="SMS Sender Name" placeholder="SupplySense" value={config.smsSenderName}
              onChange={(e) => setConfig({ ...config, smsSenderName: e.target.value })} />
          </div>
        )}
      </div>

      <Button onClick={handleSave} loading={saving} className="w-full">Save Configuration</Button>
    </div>
  )
}