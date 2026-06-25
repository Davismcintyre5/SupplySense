import { useState, useEffect, useRef } from 'react'
import { Menu, Sun, Moon, Bell } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useDashboardStore } from '../../store/dashboardStore'
import { useAuthStore } from '../../store/authStore'
import { alertService } from '../../services/alertService'
import { formatCurrency } from '../../utils/helpers'
import ProfileDropdown from './ProfileDropdown'

export default function Header() {
  const toggleSidebar = useDashboardStore((state) => state.toggleSidebar)
  const user = useAuthStore((state) => state.user)
  const navigate = useNavigate()
  const [time, setTime] = useState(new Date())
  const [dark, setDark] = useState(() => localStorage.getItem('supplysense-theme') === 'dark')
  const [alerts, setAlerts] = useState<any[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [showAlerts, setShowAlerts] = useState(false)
  const alertRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (dark) { document.documentElement.classList.add('dark'); localStorage.setItem('supplysense-theme', 'dark') }
    else { document.documentElement.classList.remove('dark'); localStorage.setItem('supplysense-theme', 'light') }
  }, [dark])

  useEffect(() => {
    fetchAlertCount()
    const interval = setInterval(fetchAlertCount, 30000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (showAlerts) fetchAlerts()
  }, [showAlerts])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (alertRef.current && !alertRef.current.contains(e.target as Node)) {
        setShowAlerts(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const fetchAlertCount = async () => {
    try {
      const res = await alertService.getUnreadCount()
      setUnreadCount(res.unreadCount || 0)
    } catch (err) {}
  }

  const fetchAlerts = async () => {
    try {
      const res = await alertService.getAll({ limit: '5' })
      setAlerts(res.alerts || [])
    } catch (err) {}
  }

  const handleMarkRead = async (id: string) => {
    try {
      await alertService.markAsRead(id)
      setAlerts(prev => prev.map(a => a._id === id ? { ...a, isRead: true } : a))
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch (err) {}
  }

  const handleMarkAllRead = async () => {
    try {
      await alertService.markAllRead()
      setAlerts(prev => prev.map(a => ({ ...a, isRead: true })))
      setUnreadCount(0)
    } catch (err) {}
  }

  const getGreeting = () => {
    const hour = time.getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
  }

  const formatTime = (date: Date) => date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })
  const formatHeaderDate = (date: Date) => date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
  const formatAlertDate = (date: string | Date) => {
    if (!date) return ''
    const d = typeof date === 'string' ? new Date(date) : date
    if (isNaN(d.getTime())) return ''
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  }

  return (
    <header className="sticky top-0 z-30 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
      <div className="flex items-center justify-between px-6 h-16">
        <button onClick={toggleSidebar} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 lg:hidden">
          <Menu size={20} />
        </button>

        <div className="flex-1 ml-2">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {getGreeting()}, <span className="font-medium text-gray-700 dark:text-gray-200">{user?.fullName || 'User'}</span>
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500">{formatHeaderDate(time)}</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:block text-right">
            <p className="text-sm font-mono font-medium text-gray-700 dark:text-gray-200">{formatTime(time)}</p>
          </div>

          <div className="relative" ref={alertRef}>
            <button
              onClick={() => setShowAlerts(!showAlerts)}
              className="relative p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 transition-colors"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {showAlerts && (
              <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 py-2 z-50 max-h-96 overflow-y-auto">
                <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100 dark:border-gray-700">
                  <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">Notifications</p>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button onClick={handleMarkAllRead} className="text-xs text-gray-400 hover:text-primary-600">Mark all read</button>
                    )}
                    <button onClick={() => { setShowAlerts(false); navigate('/dashboard/alerts') }} className="text-xs text-primary-600 hover:underline">View all</button>
                  </div>
                </div>
                {alerts.length === 0 ? (
                  <p className="text-xs text-gray-400 dark:text-gray-500 text-center py-6">No alerts</p>
                ) : (
                  alerts.map((alert) => (
                    <div key={alert._id} className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 border-b border-gray-50 dark:border-gray-700/30 last:border-0 flex items-start gap-2">
                      <span className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${alert.severity === 'critical' ? 'bg-red-500' : alert.severity === 'warning' ? 'bg-yellow-500' : 'bg-blue-500'}`} />
                      <div className="flex-1 min-w-0 cursor-pointer" onClick={() => { setShowAlerts(false); navigate('/dashboard/alerts') }}>
                        <p className="text-xs font-medium text-gray-900 dark:text-gray-100 truncate">{alert.title}</p>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">{alert.message}</p>
                        <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">{formatAlertDate(alert.createdAt)}</p>
                      </div>
                      {!alert.isRead && (
                        <button onClick={(e) => { e.stopPropagation(); handleMarkRead(alert._id) }} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-primary-600 flex-shrink-0 mt-1" title="Mark as read">
                          <span className="w-2 h-2 rounded-full bg-primary-500 block" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <button onClick={() => setDark(!dark)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 transition-colors">
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <ProfileDropdown />
        </div>
      </div>
    </header>
  )
}