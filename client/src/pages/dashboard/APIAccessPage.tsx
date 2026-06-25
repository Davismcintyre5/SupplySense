import { useState, useEffect } from 'react'
import { Key, Copy, Plus, Trash2, Shield, X, Check, Clock, AlertCircle } from 'lucide-react'
import Button from '../../components/common/Button'
import Modal from '../../components/common/Modal'
import Input from '../../components/common/Input'
import api from '../../services/api'
import { formatDate } from '../../utils/helpers'
import toast from 'react-hot-toast'

interface ApiKeyItem {
  _id: string
  name: string
  key?: string
  prefix: string
  permissions: string[]
  lastUsed: string | null
  createdAt: string
  expiresAt: string | null
  message?: string
}

const PERMISSIONS = [
  { value: 'read', label: 'Read', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  { value: 'write', label: 'Write', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
  { value: 'delete', label: 'Delete', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
  { value: 'admin', label: 'Admin', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' },
]

export default function APIAccessPage() {
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [showNewKey, setShowNewKey] = useState<ApiKeyItem | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<ApiKeyItem | null>(null)
  const [newKeyForm, setNewKeyForm] = useState({ name: '', permissions: ['read'] as string[] })
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [copied, setCopied] = useState(false)

  const fetchKeys = async () => {
    setLoading(true)
    try {
      const res = await api.get('/client/keys')
      // Axios returns data in res.data
      const data = res.data
      console.log('Keys response:', data)
      setApiKeys(data.apiKeys || [])
    } catch (err: any) {
      console.error('Fetch error:', err)
      toast.error(err?.response?.data?.message || 'Failed to load API keys')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchKeys() }, [])

  const handleCreate = async () => {
    if (!newKeyForm.name.trim()) {
      toast.error('Key name is required')
      return
    }

    setCreating(true)
    try {
      const res = await api.post('/client/keys', {
        name: newKeyForm.name,
        permissions: newKeyForm.permissions
      })

      const data = res.data
      console.log('Create response:', data)

      if (data.success && data.apiKey) {
        setShowNewKey(data.apiKey)
        setShowCreate(false)
        setNewKeyForm({ name: '', permissions: ['read'] })
        fetchKeys()
        toast.success('API key created')
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create API key')
    } finally {
      setCreating(false)
    }
  }

  const handleRevoke = async () => {
    if (!showDeleteConfirm) return

    setDeleting(true)
    try {
      await api.delete(`/client/keys/${showDeleteConfirm._id}`)
      toast.success('API key revoked')
      setShowDeleteConfirm(null)
      fetchKeys()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to revoke API key')
    } finally {
      setDeleting(false)
    }
  }

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      toast.success('API key copied to clipboard')
      setTimeout(() => setCopied(false), 3000)
    } catch {
      toast.error('Failed to copy')
    }
  }

  const togglePermission = (perm: string) => {
    setNewKeyForm(prev => ({
      ...prev,
      permissions: prev.permissions.includes(perm)
        ? prev.permissions.filter(p => p !== perm)
        : [...prev.permissions, perm]
    }))
  }

  if (loading) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6">API Access</h1>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">API Access</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Manage API keys for custom integrations
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus size={16} className="mr-1" /> Generate Key
        </Button>
      </div>

      {/* Show newly created key */}
      {showNewKey && (
        <div className="bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 rounded-xl p-6 mb-6">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              <Check size={20} className="text-green-500" />
              <h3 className="font-semibold text-gray-900 dark:text-gray-100">API Key Created</h3>
            </div>
            <button onClick={() => setShowNewKey(null)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
              <X size={18} />
            </button>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{showNewKey.message}</p>
          <div className="flex items-center gap-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3">
            <code className="flex-1 text-sm font-mono text-gray-900 dark:text-gray-100 break-all">{showNewKey.key}</code>
            <button
              onClick={() => showNewKey.key && copyToClipboard(showNewKey.key)}
              className="p-2 text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors flex-shrink-0"
              title="Copy to clipboard"
            >
              {copied ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
            </button>
          </div>
        </div>
      )}

      {/* Keys List */}
      {apiKeys.length === 0 && !loading ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-12 text-center">
          <Key size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
          <p className="text-gray-500 dark:text-gray-400 font-medium text-lg">No API Keys</p>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-1 max-w-md mx-auto">
            Generate API keys to integrate external applications with your supply chain data.
          </p>
          <Button onClick={() => setShowCreate(true)} className="mt-4">
            <Plus size={16} className="mr-1" /> Generate Your First Key
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {apiKeys.map((key) => (
            <div
              key={key._id}
              className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100">{key.name}</h3>
                  <code className="text-xs text-gray-400 dark:text-gray-500 font-mono mt-0.5 block">
                    {key.prefix}...
                  </code>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowDeleteConfirm(key)}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 border-red-200 dark:border-red-800"
                >
                  <Trash2 size={14} className="mr-1" /> Revoke
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                <div className="flex items-center gap-1.5">
                  <Shield size={12} />
                  <div className="flex gap-1">
                    {key.permissions?.map((perm) => {
                      const permInfo = PERMISSIONS.find(p => p.value === perm)
                      return (
                        <span key={perm} className={`px-1.5 py-0.5 rounded text-xs font-medium ${permInfo?.color}`}>
                          {perm}
                        </span>
                      )
                    })}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock size={12} />
                  <span>Created {formatDate(key.createdAt)}</span>
                </div>
                {key.lastUsed && (
                  <div className="flex items-center gap-1.5">
                    <Clock size={12} />
                    <span>Last used {formatDate(key.lastUsed)}</span>
                  </div>
                )}
                {key.expiresAt && (
                  <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                    <AlertCircle size={12} />
                    <span>Expires {formatDate(key.expiresAt)}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Key Modal */}
      <Modal
        isOpen={showCreate}
        onClose={() => { setShowCreate(false); setNewKeyForm({ name: '', permissions: ['read'] }) }}
        title="Generate New API Key"
      >
        <div className="space-y-4">
          <Input
            label="Key Name *"
            value={newKeyForm.name}
            onChange={(e) => setNewKeyForm({ ...newKeyForm, name: e.target.value })}
            placeholder="e.g., Mobile App, ERP Integration"
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Permissions
            </label>
            <div className="grid grid-cols-2 gap-2">
              {PERMISSIONS.map((perm) => (
                <button
                  key={perm.value}
                  onClick={() => togglePermission(perm.value)}
                  className={`flex items-center gap-2 p-2.5 rounded-lg border text-sm font-medium transition-colors ${
                    newKeyForm.permissions.includes(perm.value)
                      ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-300 dark:border-primary-700 text-primary-700 dark:text-primary-400'
                      : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <div className={`w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 ${
                    newKeyForm.permissions.includes(perm.value)
                      ? 'bg-primary-600 border-primary-600'
                      : 'border-gray-300 dark:border-gray-600'
                  }`}>
                    {newKeyForm.permissions.includes(perm.value) && <Check size={12} className="text-white" />}
                  </div>
                  <span className="capitalize">{perm.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3 flex items-start gap-2">
            <AlertCircle size={16} className="text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-700 dark:text-amber-400">
              The API key will only be shown once after creation. Make sure to copy and store it securely.
            </p>
          </div>

          <div className="flex gap-3 pt-2">
            <Button onClick={handleCreate} loading={creating} className="flex-1">
              Generate Key
            </Button>
            <Button
              variant="outline"
              onClick={() => { setShowCreate(false); setNewKeyForm({ name: '', permissions: ['read'] }) }}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(null)}
        title="Revoke API Key"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
            <AlertCircle size={24} className="text-red-600 dark:text-red-400 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-red-800 dark:text-red-300">
                Revoke "{showDeleteConfirm?.name}"?
              </p>
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                Any applications using this key will immediately lose access. This action cannot be undone.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={handleRevoke}
              loading={deleting}
              className="flex-1 bg-red-600 hover:bg-red-700 text-white"
            >
              Yes, Revoke Key
            </Button>
            <Button
              variant="outline"
              onClick={() => setShowDeleteConfirm(null)}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}