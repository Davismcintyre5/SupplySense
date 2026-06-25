import { useState, useEffect } from 'react'
import { ScrollText, Search, Filter, Download, Shield, User, Calendar, Clock, AlertCircle, Info, AlertTriangle, XCircle, ChevronLeft, ChevronRight } from 'lucide-react'
import Button from '../../components/common/Button'
import Input from '../../components/common/Input'
import api from '../../services/api'
import { formatDate } from '../../utils/helpers'
import toast from 'react-hot-toast'

interface AuditLog {
  _id: string
  action: string
  entity: string
  entityId: string | null
  performedBy: { _id: string; fullName: string; email: string } | null
  performedByName: string
  details: any
  changes: any
  ipAddress: string | null
  severity: 'info' | 'warning' | 'error' | 'critical'
  createdAt: string
}

interface Pagination {
  page: number
  limit: number
  total: number
  pages: number
}

const ENTITIES = [
  'user', 'order', 'inventory', 'supplier', 'customer', 
  'employee', 'product', 'settings', 'api_key', 'backup'
]

const SEVERITIES = [
  { value: 'info', label: 'Info', icon: Info, color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' },
  { value: 'warning', label: 'Warning', icon: AlertTriangle, color: 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20' },
  { value: 'error', label: 'Error', icon: XCircle, color: 'text-red-600 bg-red-50 dark:bg-red-900/20' },
  { value: 'critical', label: 'Critical', icon: AlertCircle, color: 'text-purple-600 bg-purple-50 dark:bg-purple-900/20' },
]

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 50, total: 0, pages: 0 })
  const [loading, setLoading] = useState(true)
  const [showFilters, setShowFilters] = useState(false)
  const [expandedLog, setExpandedLog] = useState<string | null>(null)
  
  // Filters
  const [search, setSearch] = useState('')
  const [filterEntity, setFilterEntity] = useState('')
  const [filterSeverity, setFilterSeverity] = useState('')
  const [filterDate, setFilterDate] = useState('')
  const [page, setPage] = useState(1)

  const fetchLogs = async () => {
    setLoading(true)
    try {
      const params: any = { page, limit: 50 }
      if (search) params.search = search
      if (filterEntity) params.entity = filterEntity
      if (filterSeverity) params.severity = filterSeverity
      if (filterDate) params.startDate = filterDate

      const res = await api.get('/client/audit-logs', { params })
      const data = res.data
      
      setLogs(data.logs || [])
      setPagination(data.pagination || { page: 1, limit: 50, total: 0, pages: 0 })
    } catch (err: any) {
      toast.error('Failed to load audit logs')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchLogs() }, [page, filterEntity, filterSeverity])

  const handleSearch = () => {
    setPage(1)
    fetchLogs()
  }

  const handleClearFilters = () => {
    setSearch('')
    setFilterEntity('')
    setFilterSeverity('')
    setFilterDate('')
    setPage(1)
  }

  const getSeverityInfo = (severity: string) => {
    return SEVERITIES.find(s => s.value === severity) || SEVERITIES[0]
  }

  const hasActiveFilters = search || filterEntity || filterSeverity || filterDate

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Audit Logs</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Track all actions across your organization
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)}>
            <Filter size={14} className="mr-1" /> Filters {hasActiveFilters && '•'}
          </Button>
          <Button variant="outline" size="sm">
            <Download size={14} className="mr-1" /> Export
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 mb-4">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Search logs..."
              className="w-full pl-10 pr-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <Button onClick={handleSearch} size="sm">Search</Button>
          {hasActiveFilters && (
            <Button variant="outline" size="sm" onClick={handleClearFilters}>
              Clear
            </Button>
          )}
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Entity</label>
              <select
                value={filterEntity}
                onChange={(e) => { setFilterEntity(e.target.value); setPage(1) }}
                className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              >
                <option value="">All Entities</option>
                {ENTITIES.map(entity => (
                  <option key={entity} value={entity} className="capitalize">{entity}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Severity</label>
              <select
                value={filterSeverity}
                onChange={(e) => { setFilterSeverity(e.target.value); setPage(1) }}
                className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              >
                <option value="">All Severities</option>
                {SEVERITIES.map(sev => (
                  <option key={sev.value} value={sev.value}>{sev.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Date</label>
              <input
                type="date"
                value={filterDate}
                onChange={(e) => { setFilterDate(e.target.value); setPage(1) }}
                className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              />
            </div>
          </div>
        )}
      </div>

      {/* Logs List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
        </div>
      ) : logs.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-12 text-center">
          <ScrollText size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
          <p className="text-gray-500 dark:text-gray-400 font-medium text-lg">No Audit Logs Found</p>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
            {hasActiveFilters ? 'Try adjusting your filters' : 'Actions will appear here as they happen'}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {logs.map((log) => {
            const severityInfo = getSeverityInfo(log.severity)
            const SeverityIcon = severityInfo.icon
            const isExpanded = expandedLog === log._id

            return (
              <div
                key={log._id}
                className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-sm transition-shadow"
              >
                <div
                  className="p-4 cursor-pointer"
                  onClick={() => setExpandedLog(isExpanded ? null : log._id)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className={`p-2 rounded-lg flex-shrink-0 ${severityInfo.color}`}>
                        <SeverityIcon size={16} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {log.action}
                          </span>
                          <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 capitalize">
                            {log.entity}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-xs text-gray-500 dark:text-gray-400">
                          <span className="flex items-center gap-1">
                            <User size={12} />
                            {log.performedBy?.fullName || log.performedByName}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock size={12} />
                            {formatDate(log.createdAt)}
                          </span>
                          {log.ipAddress && (
                            <span className="text-gray-400">{log.ipAddress}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 text-xs font-medium rounded-full capitalize flex-shrink-0 ${
                      log.severity === 'critical' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                      log.severity === 'error' ? 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400' :
                      log.severity === 'warning' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                      'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                    }`}>
                      {log.severity}
                    </span>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="px-4 pb-4 border-t border-gray-100 dark:border-gray-700">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                      {log.details && Object.keys(log.details).length > 0 && (
                        <div>
                          <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Details</h4>
                          <pre className="text-xs text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-900 rounded-lg p-3 overflow-x-auto font-mono">
                            {JSON.stringify(log.details, null, 2)}
                          </pre>
                        </div>
                      )}
                      {log.changes && (
                        <div>
                          <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Changes</h4>
                          <pre className="text-xs text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-900 rounded-lg p-3 overflow-x-auto font-mono">
                            {JSON.stringify(log.changes, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                    {log.entityId && (
                      <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                        <span className="text-xs text-gray-400">
                          Entity ID: <code className="text-gray-600 dark:text-gray-400">{log.entityId}</code>
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Showing {((pagination.page - 1) * pagination.limit) + 1}-
            {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(page - 1)}
              disabled={page === 1}
              className="px-3 py-1 rounded-lg text-sm border border-gray-200 dark:border-gray-700 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <ChevronLeft size={14} />
            </button>
            {Array.from({ length: pagination.pages }, (_, i) => (
              <button
                key={i}
                onClick={() => setPage(i + 1)}
                className={`px-3 py-1 rounded-lg text-sm ${
                  page === i + 1
                    ? 'bg-primary-600 text-white'
                    : 'border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                {i + 1}
              </button>
            ))}
            <button
              onClick={() => setPage(page + 1)}
              disabled={page === pagination.pages}
              className="px-3 py-1 rounded-lg text-sm border border-gray-200 dark:border-gray-700 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}