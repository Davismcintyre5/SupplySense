import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Package, ShoppingCart, Truck, TrendingUp, AlertTriangle, DollarSign, Users, ArrowRight, Sparkles, Plus, Plug } from 'lucide-react'
import { dashboardService } from '../../services/dashboardService'
import { useAuthStore } from '../../store/authStore'
import { formatCurrency, formatDate } from '../../utils/helpers'
import Chart from '../../components/common/Chart'
import Widget from '../../components/dashboard/Widget'
import AlertFeed from '../../components/dashboard/AlertFeed'

export default function DashboardPage() {
  const navigate = useNavigate()
  const organization = useAuthStore((state) => state.organization)
  const currency = organization?.settings?.currency || 'KSh'
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      try {
        const [stats, charts] = await Promise.all([dashboardService.getStats(), dashboardService.getCharts()])
        setData({ stats: stats.stats, recentOrders: stats.recentOrders, recentAlerts: stats.recentAlerts, monthlyTransactions: stats.monthlyTransactions, charts })
      } catch (err) { console.error('Dashboard error:', err) }
      finally { setLoading(false) }
    }
    fetch()
  }, [])

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>

  const { stats, recentOrders, recentAlerts, monthlyTransactions, charts } = data || {}
  const totalRevenue = monthlyTransactions?.reduce((a: number, t: any) => a + (t.total || 0), 0) || 0
  const totalTransactions = monthlyTransactions?.reduce((a: number, t: any) => a + (t.count || 0), 0) || 0

  const statCards = [
    { label: 'Total Revenue', value: formatCurrency(totalRevenue, currency), icon: DollarSign, color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20', trend: totalRevenue > 0 ? 'up' : null },
    { label: 'Active Orders', value: stats?.activeOrders || 0, sub: `${stats?.totalProducts || 0} products`, icon: ShoppingCart, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20' },
    { label: 'Total Customers', value: stats?.totalCustomers || 0, icon: Users, color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-900/20' },
    { label: 'Low Stock Items', value: stats?.lowStockProducts || 0, icon: AlertTriangle, color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/20', trend: stats?.lowStockProducts > 0 ? 'danger' : null },
  ]

  const quickActions = [
    { label: 'Connect ERP', icon: Plug, path: '/dashboard/settings', state: 'erp', color: 'bg-indigo-500 hover:bg-indigo-600' },
    { label: 'Add Product', icon: Package, path: '/dashboard/inventory', color: 'bg-amber-500 hover:bg-amber-600' },
    { label: 'New Order', icon: ShoppingCart, path: '/dashboard/orders', color: 'bg-primary-500 hover:bg-primary-600' },
    { label: 'Add Customer', icon: Users, path: '/dashboard/customers', color: 'bg-purple-500 hover:bg-purple-600' },
  ]

  const isERP = organization?.mode === 'erp'

  return (
    <div>
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {statCards.map((stat) => (
          <div key={stat.label} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className={`p-2.5 rounded-xl ${stat.bg}`}><stat.icon size={22} className={stat.color} /></div>
              {stat.trend === 'up' && <TrendingUp size={16} className="text-emerald-500" />}
              {stat.trend === 'danger' && <AlertTriangle size={16} className="text-red-500" />}
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-3">{stat.value}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{stat.label}</p>
            {stat.sub && <p className="text-xs text-gray-400 mt-0.5">{stat.sub}</p>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Quick Actions */}
        {!isERP && (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map((action) => (
                <button
                  key={action.label}
                  onClick={() => navigate(action.path, action.state ? { state: { tab: action.state } } : undefined)}
                  className={`${action.color} text-white p-3 rounded-xl text-sm font-medium flex items-center gap-2 transition-colors`}
                >
                  <action.icon size={16} /> {action.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Revenue Chart */}
        <div className={isERP ? 'lg:col-span-2' : ''}>
          <Widget title="Monthly Revenue">
            <Chart type="line" data={charts?.monthlyRevenue || []} dataKeys={['revenue']} xKey="_id" height={isERP ? 300 : 220} />
          </Widget>
        </div>

        {/* AI Insights Card */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 bg-gradient-to-br from-primary-50 to-white dark:from-primary-900/20 dark:to-gray-800">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={18} className="text-primary-500" />
            <h3 className="font-semibold text-gray-900 dark:text-white">AI Insights</h3>
          </div>
          <div className="space-y-3 text-sm">
            {stats?.lowStockProducts > 0 && (
              <p className="text-gray-600 dark:text-gray-400">⚠️ <strong className="text-red-500">{stats.lowStockProducts} items</strong> running low on stock.</p>
            )}
            {stats?.totalCustomers > 0 && (
              <p className="text-gray-600 dark:text-gray-400">👥 <strong className="text-blue-500">{stats.totalCustomers} customers</strong> in your database.</p>
            )}
            {totalRevenue > 0 && (
              <p className="text-gray-600 dark:text-gray-400">📈 Revenue of <strong className="text-emerald-500">{formatCurrency(totalRevenue, currency)}</strong> from {totalTransactions} transactions.</p>
            )}
            {!stats?.lowStockProducts && !stats?.totalCustomers && totalRevenue === 0 && (
              <p className="text-gray-400 text-xs">Start adding data to get AI-powered insights.</p>
            )}
          </div>
          <button onClick={() => navigate('/dashboard/ai-insights')} className="flex items-center gap-1 text-xs text-primary-500 hover:underline mt-3">
            View full insights <ArrowRight size={12} />
          </button>
        </div>
      </div>

      {/* Recent Transactions */}
      {stats?.recentTransactions?.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-gray-900 dark:text-white">Recent Transactions</h3>
            <button onClick={() => navigate('/dashboard/transactions')} className="text-xs text-primary-500 hover:underline flex items-center gap-1">View all <ArrowRight size={12} /></button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700 text-left text-xs text-gray-500">
                  <th className="pb-2">Ref</th><th className="pb-2">Type</th><th className="pb-2">Date</th><th className="pb-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentTransactions.slice(0, 5).map((tx: any) => (
                  <tr key={tx._id} className="border-b border-gray-100 dark:border-gray-700/50">
                    <td className="py-2 font-mono text-xs text-gray-900 dark:text-white">{tx.transactionNumber?.slice(-8)}</td>
                    <td className="py-2 text-gray-600 dark:text-gray-400 capitalize">{tx.type}</td>
                    <td className="py-2 text-gray-500 text-xs">{formatDate(tx.transactionDate)}</td>
                    <td className="py-2 text-right font-medium">{formatCurrency(tx.amount, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Alerts Feed */}
      {recentAlerts?.length > 0 && (
        <div className="mb-6"><AlertFeed alerts={recentAlerts} /></div>
      )}

      {/* Empty State */}
      {!stats?.totalProducts && !stats?.totalCustomers && !totalRevenue && (
        <div className="text-center py-16 text-gray-400">
          <Package size={48} className="mx-auto mb-4 opacity-50" />
          <p className="text-lg font-medium">Welcome to SupplySense!</p>
          <p className="text-sm mt-1">Get started by connecting your ERP or adding data manually.</p>
          <div className="flex justify-center gap-3 mt-6">
            <button onClick={() => navigate('/dashboard/settings', { state: { tab: 'erp' } })} className="bg-indigo-500 hover:bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
              <Plug size={14} /> Connect ERP
            </button>
            <button onClick={() => navigate('/dashboard/inventory')} className="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
              <Package size={14} /> Add Product
            </button>
          </div>
        </div>
      )}
    </div>
  )
}