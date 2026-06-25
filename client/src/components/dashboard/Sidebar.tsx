import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, ArrowLeftRight, Package, ShoppingCart,
  Users, Truck, UserRound, BarChart3, Bell, Settings, ChevronLeft, ChevronRight,
  FileText, Target, Key, ScrollText
} from 'lucide-react'
import { useDashboardStore } from '../../store/dashboardStore'
import { useAuthStore } from '../../store/authStore'
import { classNames } from '../../utils/helpers'
import toast from 'react-hot-toast'

const allNavItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', end: true, blocked: false, moduleKey: 'dashboard', enterpriseOnly: false },
  { to: '/dashboard/transactions', icon: ArrowLeftRight, label: 'Transactions', blocked: false, moduleKey: 'transactions', enterpriseOnly: false },
  { to: '/dashboard/orders', icon: ShoppingCart, label: 'Orders', blocked: false, moduleKey: 'orders', enterpriseOnly: false },
  { to: '/dashboard/inventory', icon: Package, label: 'Inventory', blocked: false, moduleKey: 'inventory', enterpriseOnly: false },
  { to: '/dashboard/suppliers', icon: Truck, label: 'Suppliers', blocked: false, moduleKey: 'suppliers', enterpriseOnly: false },
  { to: '/dashboard/customers', icon: Users, label: 'Customers', blocked: false, moduleKey: 'customers', enterpriseOnly: false },
  { to: '/dashboard/employees', icon: UserRound, label: 'Employees', blocked: true, moduleKey: 'employees', enterpriseOnly: false },
  { to: '/dashboard/ai-insights', icon: BarChart3, label: 'AI Insights', blocked: true, moduleKey: 'aiInsights', enterpriseOnly: false },
  { to: '/dashboard/reports', icon: FileText, label: 'Reports', blocked: false, moduleKey: 'reports', enterpriseOnly: false },
  { to: '/dashboard/crm', icon: Target, label: 'CRM Pipeline', blocked: true, moduleKey: 'crm', enterpriseOnly: true },
  { to: '/dashboard/supply-chain', icon: Truck, label: 'Supply Chain', blocked: false, moduleKey: 'supply_chain', enterpriseOnly: false },
  { to: '/dashboard/api-access', icon: Key, label: 'API Access', blocked: true, moduleKey: 'api_access', enterpriseOnly: true },
  { to: '/dashboard/audit-logs', icon: ScrollText, label: 'Audit Logs', blocked: true, moduleKey: 'audit_logs', enterpriseOnly: true },
  { to: '/dashboard/alerts', icon: Bell, label: 'Alerts', blocked: false, moduleKey: 'alerts', enterpriseOnly: false },
]

export default function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useDashboardStore()
  const organization = useAuthStore((state) => state.organization)
  const isTrial = organization?.plan === 'trial'
  const isEnterprise = organization?.plan === 'enterprise'
  const enabledModules = organization?.enabledModules || {}

  const navItems = allNavItems.filter(item => enabledModules[item.moduleKey] !== false)

  const handleClick = (e: React.MouseEvent, item: typeof allNavItems[0]) => {
    if (isTrial && item.blocked && !item.enterpriseOnly) {
      e.preventDefault()
      toast('Upgrade to Standard or Pro+ to access this feature', { icon: '🔒' })
    } else if (item.enterpriseOnly && !isEnterprise) {
      e.preventDefault()
      toast('Upgrade to Enterprise to access this feature', { icon: '🔒' })
    }
  }

  const isBlocked = (item: typeof allNavItems[0]) => {
    if (item.enterpriseOnly && !isEnterprise) return true
    if (isTrial && item.blocked) return true
    return false
  }

  return (
    <aside className={classNames('fixed left-0 top-0 h-full bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 z-40 transition-all duration-300 flex flex-col', sidebarCollapsed ? 'w-20' : 'w-64')}>
      <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200 dark:border-gray-800">
        {!sidebarCollapsed && (
          <div className="min-w-0">
            <span className="text-lg font-bold text-primary-600 block truncate">SupplySense</span>
            {organization?.name && <span className="text-xs text-gray-500 dark:text-gray-400 block truncate">{organization.name}</span>}
          </div>
        )}
        <button onClick={toggleSidebar} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 flex-shrink-0">
          {sidebarCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>

      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} onClick={(e) => handleClick(e, item)}
            className={({ isActive }) => classNames(
              'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
              isActive ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-400'
                : isBlocked(item) ? 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800',
              sidebarCollapsed && 'justify-center px-2'
            )}
          >
            <item.icon size={20} />
            {!sidebarCollapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-800 space-y-2">
        <NavLink to="/dashboard/settings" className={({ isActive }) => classNames(
          'flex items-center gap-2 px-1 py-1.5 rounded-lg text-sm transition-colors',
          isActive ? 'text-primary-600 font-medium' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800',
          sidebarCollapsed && 'justify-center'
        )}>
          <Settings size={18} />
          {!sidebarCollapsed && <span>Settings</span>}
        </NavLink>
        <p className="text-[10px] text-gray-400 dark:text-gray-500 text-center">v1.0.0</p>
      </div>
    </aside>
  )
}