import { useState, useEffect } from 'react'
import { adminSettingsService } from '../../services/adminSettingsService'
import Input from '../common/Input'
import Button from '../common/Button'
import toast from 'react-hot-toast'
import { Wrench, Send, Power, AlertTriangle } from 'lucide-react'

export default function MaintenanceTab() {
  const [config, setConfig] = useState({
    enabled: false,
    message: '',
    startTime: '',
    endTime: ''
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await adminSettingsService.getSystemSettings()
        if (res?.maintenance) {
          setConfig({
            enabled: res.maintenance.enabled || false,
            message: res.maintenance.message || '',
            startTime: res.maintenance.startTime ? new Date(res.maintenance.startTime).toISOString().slice(0, 16) : '',
            endTime: res.maintenance.endTime ? new Date(res.maintenance.endTime).toISOString().slice(0, 16) : ''
          })
        }
      } catch (err) { toast.error('Failed to load') }
      finally { setLoading(false) }
    }
    fetch()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      await adminSettingsService.updateSystemSettings({
        maintenance: {
          ...config,
          startTime: config.startTime ? new Date(config.startTime).toISOString() : null,
          endTime: config.endTime ? new Date(config.endTime).toISOString() : null
        }
      })
      toast.success('Maintenance settings saved')
    } catch (err) { toast.error('Failed to save') }
    finally { setSaving(false) }
  }

  const handleToggle = async () => {
    const newEnabled = !config.enabled
    setConfig({ ...config, enabled: newEnabled })
    setSaving(true)
    try {
      await adminSettingsService.updateSystemSettings({
        maintenance: {
          ...config,
          enabled: newEnabled,
          startTime: config.startTime ? new Date(config.startTime).toISOString() : null,
          endTime: config.endTime ? new Date(config.endTime).toISOString() : null
        }
      })
      toast.success(newEnabled ? 'Maintenance mode ON — tenants notified' : 'Maintenance mode OFF — tenants notified')
    } catch (err) { toast.error('Failed to toggle') }
    finally { setSaving(false) }
  }

  const handleAnnounce = async () => {
    if (!config.message) { toast.error('Enter a message first'); return }
    setSending(true)
    try {
      const res = await adminSettingsService.sendMaintenanceAnnouncement({
        message: config.message,
        startTime: config.startTime ? new Date(config.startTime).toISOString() : null,
        endTime: config.endTime ? new Date(config.endTime).toISOString() : null
      })
      toast.success(res?.message || 'Announcement sent')
    } catch (err) { toast.error('Failed to send') }
    finally { setSending(false) }
  }

  if (loading) return <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 max-w-2xl space-y-6">
      <div className="flex items-center gap-3 pb-4 border-b border-gray-200 dark:border-gray-700">
        <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg"><Wrench size={24} className="text-orange-600" /></div>
        <div><h3 className="font-semibold text-gray-700 dark:text-gray-200">Maintenance Mode</h3><p className="text-xs text-gray-500">Schedule maintenance and notify tenants</p></div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Message to Tenants</label>
          <textarea value={config.message} onChange={(e) => setConfig({ ...config, message: e.target.value })} rows={3}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100"
            placeholder="We are upgrading our servers to improve performance. The platform will be unavailable during this time." />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input label="Start Time" type="datetime-local" value={config.startTime} onChange={(e) => setConfig({ ...config, startTime: e.target.value })} />
          <Input label="End Time" type="datetime-local" value={config.endTime} onChange={(e) => setConfig({ ...config, endTime: e.target.value })} />
        </div>
      </div>

      <div className="flex gap-3">
        <Button variant="secondary" onClick={handleSave} loading={saving} className="flex-1">
          <Wrench size={14} className="mr-2" /> Save Schedule
        </Button>
        <Button variant="secondary" onClick={handleAnnounce} loading={sending} className="flex-1">
          <Send size={14} className="mr-2" /> Send Announcement
        </Button>
      </div>

      <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-semibold text-gray-700 dark:text-gray-200 flex items-center gap-2">
              <Power size={18} className={config.enabled ? 'text-green-600' : 'text-gray-400'} />
              Maintenance Mode
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {config.enabled ? 'ON — API is blocked for tenants. Only admin can access.' : 'OFF — Normal operation.'}
            </p>
          </div>
          <button
            onClick={handleToggle}
            className={`relative w-14 h-7 rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-orange-400 ${config.enabled ? 'bg-orange-600 shadow-md' : 'bg-gray-300 dark:bg-gray-600'}`}
          >
            <span className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform duration-200 ${config.enabled ? 'translate-x-7' : 'translate-x-0'}`} />
          </button>
        </div>
        {config.enabled && (
          <div className="mt-3 p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg flex items-start gap-2">
            <AlertTriangle size={16} className="text-orange-600 mt-0.5" />
            <p className="text-xs text-orange-700 dark:text-orange-400">Maintenance mode is active. Non-admin users cannot access the platform.</p>
          </div>
        )}
      </div>
    </div>
  )
}