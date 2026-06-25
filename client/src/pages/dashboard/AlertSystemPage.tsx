import { useState, useEffect } from 'react'
import { alertService } from '../../services/alertService'
import Button from '../../components/common/Button'
import { formatDate } from '../../utils/helpers'
import { ALERT_SEVERITY_COLORS } from '../../utils/constants'
import { Check, X, Bell, Package, TrendingUp, Users } from 'lucide-react'
import toast from 'react-hot-toast'

export default function AlertSystemPage() {
  const [alerts, setAlerts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'all' | 'inventory' | 'transactions' | 'customers'>('all')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)

  useEffect(() => { fetchAlerts() }, [page, tab])

  const fetchAlerts = async () => {
    setLoading(true)
    try {
      const params: any = { page, limit: 20 }
      if (tab !== 'all') {
        if (tab === 'inventory') params.alertType = 'low_stock'
        else if (tab === 'transactions') params.alertType = 'transaction_anomaly'
        else if (tab === 'customers') params.alertType = 'customer_churn_risk'
      }
      const res = await alertService.getAll(params)
      setAlerts(res.alerts || [])
      setTotal(res.pagination?.total || 0)
      setPages(res.pagination?.pages || 1)
    } catch (err) { toast.error('Failed to load alerts') }
    finally { setLoading(false) }
  }

  const handleMarkRead = async (id: string) => {
    await alertService.markAsRead(id)
    fetchAlerts()
  }

  const handleMarkAll = async () => {
    await alertService.markAllRead()
    fetchAlerts()
    toast.success('All marked as read')
  }

  const handleDismiss = async (id: string) => {
    await alertService.dismissAlert(id)
    fetchAlerts()
  }

  const handleAction = async (id: string) => {
    await alertService.actionAlert(id, 'Resolved')
    fetchAlerts()
    toast.success('Action recorded')
  }

  const tabs = [
    { key: 'all', label: 'All', count: total },
    { key: 'inventory', label: 'Inventory', icon: Package },
    { key: 'transactions', label: 'Transactions', icon: TrendingUp },
    { key: 'customers', label: 'Customers', icon: Users },
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Alerts</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{total} alerts</p>
        </div>
        <Button variant="secondary" onClick={handleMarkAll}>Mark All Read</Button>
      </div>

      <div className="flex gap-2 mb-4 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
        {tabs.map(t => (
          <button key={t.key} onClick={() => { setTab(t.key as any); setPage(1) }}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${tab === t.key ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}>
            {t.icon && <t.icon size={14} />} {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>
      ) : alerts.length === 0 ? (
        <div className="text-center py-16 text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-800 rounded-xl border">
          <Bell size={40} className="mx-auto mb-3 opacity-50" />
          <p className="font-medium">No alerts</p>
          <p className="text-xs mt-1">Everything looks good</p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {alerts.map((alert) => (
              <div key={alert._id} className={`bg-white dark:bg-gray-800 rounded-xl border p-4 flex items-start gap-4 ${!alert.isRead ? 'border-primary-300 dark:border-primary-700' : 'border-gray-200 dark:border-gray-700'}`}>
                <span className={`px-2 py-0.5 rounded text-xs font-medium mt-0.5 ${ALERT_SEVERITY_COLORS[alert.severity] || ''}`}>{alert.severity}</span>
                <div className="flex-1">
                  <p className="font-medium text-sm text-gray-900 dark:text-gray-100">{alert.title}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{alert.message}</p>
                  <p className="text-xs text-gray-400 mt-2">{formatDate(alert.createdAt)}</p>
                </div>
                <div className="flex items-center gap-1">
                  {!alert.isRead && (
                    <button onClick={() => handleMarkRead(alert._id)} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700" title="Mark read">
                      <span className="w-2 h-2 rounded-full bg-primary-500 block" />
                    </button>
                  )}
                  {!alert.isActioned && (
                    <button onClick={() => handleAction(alert._id)} className="p-1 rounded hover:bg-green-50 dark:hover:bg-green-900/20 text-green-600" title="Resolve"><Check size={14} /></button>
                  )}
                  <button onClick={() => handleDismiss(alert._id)} className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500" title="Dismiss"><X size={14} /></button>
                </div>
              </div>
            ))}
          </div>
          {pages > 1 && (
            <div className="flex justify-center gap-2 mt-4">
              {Array.from({ length: pages }, (_, i) => (
                <button key={i} onClick={() => setPage(i + 1)} className={`px-3 py-1 rounded text-sm ${page === i + 1 ? 'bg-primary-600 text-white' : 'bg-gray-100 dark:bg-gray-700'}`}>{i + 1}</button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}