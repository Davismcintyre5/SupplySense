import { useState, useEffect } from 'react'
import { Truck, Users, FileText, Plus, Edit3, Trash2, Search, Package, CheckCircle, XCircle } from 'lucide-react'
import Button from '../../components/common/Button'
import Modal from '../../components/common/Modal'
import Input from '../../components/common/Input'
import Table from '../../components/common/Table'
import api from '../../services/api'
import { formatDate, formatCurrency } from '../../utils/helpers'
import toast from 'react-hot-toast'

const tabs = [
  { key: 'pos', label: 'Purchase Orders', icon: Truck },
  { key: 'suppliers', label: 'Suppliers', icon: Users },
  { key: 'requisitions', label: 'Requisitions', icon: FileText },
]

const STATUS_BADGES: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
  submitted: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  approved: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  ordered: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  delivered: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  cancelled: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
}

// ==================== PURCHASE ORDERS TAB ====================
function PurchaseOrdersTab() {
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [showReceive, setShowReceive] = useState<any>(null)
  const [saving, setSaving] = useState(false)
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total: 0, pages: 0 })
  const [receiveQuantities, setReceiveQuantities] = useState<Record<number, number>>({})
  const [form, setForm] = useState({
    supplierId: '', supplierName: '', orderDate: new Date().toISOString().split('T')[0],
    expectedDelivery: '', items: [{ description: '', quantity: 1, unit: 'pcs', unitPrice: 0 }], notes: ''
  })

  const fetchOrders = async () => {
    setLoading(true)
    try {
      const params: any = { page, limit: 20 }
      if (statusFilter) params.status = statusFilter
      const res = await api.get('/client/purchase-orders', { params })
      setOrders(res.data.data || [])
      setPagination(res.data.pagination || { total: 0, pages: 0 })
    } catch { toast.error('Failed to load orders') }
    finally { setLoading(false) }
  }

  const fetchSuppliers = async () => {
    try {
      const res = await api.get('/client/purchase-orders/suppliers')
      setSuppliers(res.data.data || [])
    } catch {}
  }

  useEffect(() => { fetchOrders() }, [page, statusFilter])
  useEffect(() => { fetchSuppliers() }, [])

  const addItem = () => setForm(prev => ({
    ...prev, items: [...prev.items, { description: '', quantity: 1, unit: 'pcs', unitPrice: 0 }]
  }))

  const updateItem = (idx: number, field: string, value: any) => {
    const items = [...form.items]
    items[idx] = { ...items[idx], [field]: field === 'description' || field === 'unit' ? value : Number(value) || 0 }
    setForm(prev => ({ ...prev, items }))
  }

  const removeItem = (idx: number) => setForm(prev => ({
    ...prev, items: prev.items.filter((_, i) => i !== idx)
  }))

  const totalAmount = form.items.reduce((s, i) => s + (i.quantity * i.unitPrice), 0)

  const handleCreate = async () => {
    if (!form.supplierName || !form.items.length) { toast.error('Supplier and at least one item required'); return }
    setSaving(true)
    try {
      await api.post('/client/purchase-orders', form)
      toast.success('Purchase order created')
      setShowForm(false)
      resetForm()
      fetchOrders()
    } catch (err: any) { toast.error(err?.response?.data?.message || 'Failed') }
    finally { setSaving(false) }
  }

  const handleReceive = async () => {
    setSaving(true)
    try {
      await api.put(`/client/purchase-orders/${showReceive._id}/receive`, {
        quantities: receiveQuantities
      })
      toast.success('Goods received')
      setShowReceive(null)
      setReceiveQuantities({})
      fetchOrders()
    } catch (err: any) { toast.error(err?.response?.data?.message || 'Failed') }
    finally { setSaving(false) }
  }

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await api.patch(`/client/purchase-orders/${id}/status`, { status })
      toast.success(`Order ${status}`)
      fetchOrders()
    } catch { toast.error('Failed to update status') }
  }

  const resetForm = () => setForm({
    supplierId: '', supplierName: '', orderDate: new Date().toISOString().split('T')[0],
    expectedDelivery: '', items: [{ description: '', quantity: 1, unit: 'pcs', unitPrice: 0 }], notes: ''
  })

  const columns = [
    { key: 'orderNumber', header: 'PO #', render: (o: any) => (
      <span className="font-medium text-gray-900 dark:text-gray-100 text-sm">{o.orderNumber}</span>
    )},
    { key: 'supplierName', header: 'Supplier', render: (o: any) => (
      <span className="text-sm">{o.supplierName}</span>
    )},
    { key: 'orderDate', header: 'Date', render: (o: any) => (
      <span className="text-xs text-gray-500 dark:text-gray-400">{formatDate(o.orderDate)}</span>
    )},
    { key: 'total', header: 'Total', render: (o: any) => (
      <span className="font-medium text-primary-600 dark:text-primary-400 text-sm">{formatCurrency(o.total)}</span>
    )},
    { key: 'status', header: 'Status', render: (o: any) => (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${STATUS_BADGES[o.status] || ''}`}>
        {o.status}
      </span>
    )},
    { key: 'actions', header: '', className: 'text-right', render: (o: any) => (
      <div className="flex justify-end gap-1">
        {o.status === 'draft' && (
          <button onClick={() => handleStatusChange(o._id, 'submitted')} className="text-xs text-blue-600 hover:text-blue-700 px-2 py-1 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20">Submit</button>
        )}
        {['submitted', 'approved', 'ordered'].includes(o.status) && (
          <button onClick={() => { setShowReceive(o); setReceiveQuantities({}) }} className="text-xs text-green-600 hover:text-green-700 px-2 py-1 rounded hover:bg-green-50 dark:hover:bg-green-900/20">
            <Package size={12} className="inline mr-1" />Receive
          </button>
        )}
        {(o.status === 'draft' || o.status === 'cancelled') && (
          <button onClick={() => handleStatusChange(o._id, 'cancelled')} className="text-xs text-red-600 hover:text-red-700 px-2 py-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20">
            <XCircle size={12} className="inline mr-1" />Cancel
          </button>
        )}
      </div>
    )}
  ]

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1) }} className="px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 w-full sm:w-auto">
          <option value="">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="submitted">Submitted</option>
          <option value="approved">Approved</option>
          <option value="ordered">Ordered</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <Button size="sm" onClick={() => { resetForm(); setShowForm(true) }}>
          <Plus size={14} className="mr-1" /> New PO
        </Button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        <Table columns={columns} data={orders} loading={loading} emptyMessage="No purchase orders found" />
      </div>

      {pagination.pages > 1 && (
        <div className="flex justify-center gap-2 mt-4">
          {Array.from({ length: pagination.pages }, (_, i) => (
            <button key={i} onClick={() => setPage(i + 1)} className={`px-3 py-1 rounded text-sm ${page === i + 1 ? 'bg-primary-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'}`}>{i + 1}</button>
          ))}
        </div>
      )}

      {/* Create PO Modal */}
      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="New Purchase Order">
        <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Supplier Name *" value={form.supplierName} onChange={e => setForm({ ...form, supplierName: e.target.value })} placeholder="Supplier name" />
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Or Select</label>
              <select value={form.supplierId} onChange={e => {
                const s = suppliers.find(s => s._id === e.target.value)
                setForm({ ...form, supplierId: e.target.value, supplierName: s?.name || form.supplierName })
              }} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100">
                <option value="">Select supplier</option>
                {suppliers.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Order Date" type="date" value={form.orderDate} onChange={e => setForm({ ...form, orderDate: e.target.value })} />
            <Input label="Expected Delivery" type="date" value={form.expectedDelivery} onChange={e => setForm({ ...form, expectedDelivery: e.target.value })} />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Items</label>
            <div className="space-y-2">
              {form.items.map((item, idx) => (
                <div key={idx} className="flex gap-2 items-end bg-gray-50 dark:bg-gray-700/30 p-2 rounded-lg">
                  <div className="flex-1">
                    <Input placeholder="Description" value={item.description} onChange={e => updateItem(idx, 'description', e.target.value)} />
                  </div>
                  <div className="w-16">
                    <Input type="number" placeholder="Qty" value={item.quantity} onChange={e => updateItem(idx, 'quantity', e.target.value)} />
                  </div>
                  <div className="w-24">
                    <Input type="number" step="0.01" placeholder="Price" value={item.unitPrice} onChange={e => updateItem(idx, 'unitPrice', e.target.value)} />
                  </div>
                  <button onClick={() => removeItem(idx)} className="text-red-500 hover:text-red-700 text-sm p-1">✕</button>
                </div>
              ))}
            </div>
            <button onClick={addItem} className="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 mt-2 font-medium">+ Add Item</button>
          </div>
          
          <p className="text-right text-sm text-gray-600 dark:text-gray-400">
            Total: <span className="font-bold text-primary-600 dark:text-primary-400">{formatCurrency(totalAmount)}</span>
          </p>
          
          <Input label="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Optional notes" />
          
          <div className="flex gap-3 pt-2 border-t border-gray-100 dark:border-gray-700">
            <Button onClick={handleCreate} loading={saving} className="flex-1">Create PO</Button>
            <Button variant="outline" onClick={() => setShowForm(false)} className="flex-1">Cancel</Button>
          </div>
        </div>
      </Modal>

      {/* Receive Goods Modal */}
      <Modal isOpen={!!showReceive} onClose={() => setShowReceive(null)} title={`Receive Goods - ${showReceive?.orderNumber}`}>
        <div className="space-y-3">
          {showReceive?.items?.map((item: any, idx: number) => (
            <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700/30 rounded-lg">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{item.description}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Ordered: {item.quantity} | Received: {item.receivedQuantity || 0}</p>
              </div>
              <div className="w-24">
                <Input
                  type="number"
                  placeholder="Qty"
                  min={0}
                  max={item.quantity - (item.receivedQuantity || 0)}
                  value={receiveQuantities[idx] || ''}
                  onChange={e => setReceiveQuantities(prev => ({ ...prev, [idx]: Number(e.target.value) || 0 }))}
                />
              </div>
            </div>
          ))}
          <Button onClick={handleReceive} loading={saving} className="w-full">
            <Package size={14} className="mr-1" /> Confirm Receipt
          </Button>
        </div>
      </Modal>
    </div>
  )
}

// ==================== SUPPLIERS TAB ====================
function SuppliersTab() {
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editSupplier, setEditSupplier] = useState<any>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total: 0, pages: 0 })
  const [form, setForm] = useState({
    name: '', email: '', phone: '', contactPerson: '',
    street: '', city: '', state: '', country: '',
    deliveryTimeline: '', deliveryTimelineUnit: 'days',
    paymentTerms: '', notes: ''
  })

  const fetchSuppliers = async () => {
    setLoading(true)
    try {
      const res = await api.get('/client/suppliers', { params: { page, limit: 12, search: search || undefined } })
      setSuppliers(res.data.suppliers || [])
      setPagination(res.data.pagination || { total: 0, pages: 0 })
    } catch { toast.error('Failed to load suppliers') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchSuppliers() }, [page])

  const handleSave = async () => {
    if (!form.name || !form.email) { toast.error('Name and email required'); return }
    setSaving(true)
    try {
      if (editSupplier) {
        await api.put(`/client/suppliers/${editSupplier._id}`, form)
        toast.success('Supplier updated')
      } else {
        await api.post('/client/suppliers', form)
        toast.success('Supplier created')
      }
      setShowForm(false)
      setEditSupplier(null)
      resetForm()
      fetchSuppliers()
    } catch (err: any) { toast.error(err?.response?.data?.message || 'Failed') }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    try {
      await api.delete(`/client/suppliers/${deleteId}`)
      toast.success('Supplier removed')
      setDeleteId(null)
      fetchSuppliers()
    } catch { toast.error('Failed to delete') }
  }

  const resetForm = () => setForm({
    name: '', email: '', phone: '', contactPerson: '',
    street: '', city: '', state: '', country: '',
    deliveryTimeline: '', deliveryTimelineUnit: 'days',
    paymentTerms: '', notes: ''
  })

  const openEdit = (s: any) => {
    setEditSupplier(s)
    setForm({
      name: s.name, email: s.email, phone: s.phone || '', contactPerson: s.contactPerson || '',
      street: s.address?.street || '', city: s.address?.city || '',
      state: s.address?.state || '', country: s.address?.country || '',
      deliveryTimeline: String(s.deliveryTimeline || ''), deliveryTimelineUnit: s.deliveryTimelineUnit || 'days',
      paymentTerms: s.paymentTerms || '', notes: s.notes || ''
    })
    setShowForm(true)
  }

  const columns = [
    { key: 'name', header: 'Supplier', render: (s: any) => (
      <div>
        <p className="font-medium text-gray-900 dark:text-gray-100 text-sm">{s.name}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">{s.email}</p>
      </div>
    )},
    { key: 'contactPerson', header: 'Contact', render: (s: any) => (
      <div>
        <p className="text-sm text-gray-700 dark:text-gray-300">{s.contactPerson || '—'}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">{s.phone || '—'}</p>
      </div>
    )},
    { key: 'reliabilityScore', header: 'Reliability', render: (s: any) => (
      <div className="flex items-center gap-2">
        <div className="w-16 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <div className={`h-full rounded-full ${s.reliabilityScore >= 80 ? 'bg-green-500' : s.reliabilityScore >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`} style={{ width: `${s.reliabilityScore || 0}%` }} />
        </div>
        <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{s.reliabilityScore || 0}%</span>
      </div>
    )},
    { key: 'totalOrders', header: 'Orders', render: (s: any) => (
      <span className="text-sm text-gray-600 dark:text-gray-400">{s.totalOrders || 0}</span>
    )},
    { key: 'actions', header: '', className: 'text-right', render: (s: any) => (
      <div className="flex justify-end gap-1">
        <button onClick={() => openEdit(s)} className="p-1.5 text-gray-400 hover:text-primary-500 rounded hover:bg-gray-100 dark:hover:bg-gray-700"><Edit3 size={14} /></button>
        <button onClick={() => setDeleteId(s._id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded hover:bg-red-50 dark:hover:bg-red-900/20"><Trash2 size={14} /></button>
      </div>
    )}
  ]

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-4">
        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            onKeyDown={(e) => e.key === 'Enter' && fetchSuppliers()}
            placeholder="Search suppliers..."
            className="w-full pl-9 pr-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>
        <Button size="sm" onClick={() => { setEditSupplier(null); resetForm(); setShowForm(true) }}>
          <Plus size={14} className="mr-1" /> Add Supplier
        </Button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        <Table columns={columns} data={suppliers} loading={loading} emptyMessage="No suppliers found" />
      </div>

      {pagination.pages > 1 && (
        <div className="flex justify-center gap-2 mt-4">
          {Array.from({ length: pagination.pages }, (_, i) => (
            <button key={i} onClick={() => setPage(i + 1)} className={`px-3 py-1 rounded text-sm ${page === i + 1 ? 'bg-primary-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'}`}>{i + 1}</button>
          ))}
        </div>
      )}

      {/* Supplier Form Modal */}
      <Modal isOpen={showForm} onClose={() => { setShowForm(false); setEditSupplier(null) }} title={editSupplier ? 'Edit Supplier' : 'Add Supplier'}>
        <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Company Name *" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            <Input label="Email *" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
            <Input label="Contact Person" value={form.contactPerson} onChange={e => setForm({ ...form, contactPerson: e.target.value })} />
          </div>
          <Input label="Street Address" value={form.street} onChange={e => setForm({ ...form, street: e.target.value })} />
          <div className="grid grid-cols-3 gap-3">
            <Input label="City" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} />
            <Input label="State" value={form.state} onChange={e => setForm({ ...form, state: e.target.value })} />
            <Input label="Country" value={form.country} onChange={e => setForm({ ...form, country: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Delivery Timeline" type="number" value={form.deliveryTimeline} onChange={e => setForm({ ...form, deliveryTimeline: e.target.value })} />
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Unit</label>
              <select value={form.deliveryTimelineUnit} onChange={e => setForm({ ...form, deliveryTimelineUnit: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100">
                <option value="days">Days</option>
                <option value="hours">Hours</option>
                <option value="weeks">Weeks</option>
              </select>
            </div>
          </div>
          <Input label="Payment Terms" value={form.paymentTerms} onChange={e => setForm({ ...form, paymentTerms: e.target.value })} placeholder="e.g., Net 30" />
          <Input label="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
          <div className="flex gap-3 pt-2 border-t border-gray-100 dark:border-gray-700">
            <Button onClick={handleSave} loading={saving} className="flex-1">{editSupplier ? 'Update' : 'Create'}</Button>
            <Button variant="outline" onClick={() => { setShowForm(false); setEditSupplier(null) }} className="flex-1">Cancel</Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Remove Supplier">
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">This will deactivate the supplier. Are you sure?</p>
          <div className="flex gap-3">
            <Button onClick={handleDelete} className="flex-1 bg-red-600 hover:bg-red-700 text-white">Yes, Remove</Button>
            <Button variant="outline" onClick={() => setDeleteId(null)} className="flex-1">Cancel</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

// ==================== REQUISITIONS TAB ====================
function RequisitionsTab() {
  const [requisitions, setRequisitions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total: 0, pages: 0 })
  const [form, setForm] = useState({
    supplierId: '', items: [{ productName: '', quantity: 1, unit: 'pcs', estimatedUnitPrice: 0 }],
    reason: '', requestedBy: '', priority: 'medium', notes: ''
  })

  const fetchRequisitions = async () => {
    setLoading(true)
    try {
      const res = await api.get('/client/requisitions', { params: { page, limit: 20 } })
      setRequisitions(res.data.data || [])
      setPagination(res.data.pagination || { total: 0, pages: 0 })
    } catch { toast.error('Failed to load requisitions') }
    finally { setLoading(false) }
  }

  const fetchSuppliers = async () => {
    try {
      const res = await api.get('/client/suppliers', { params: { limit: 100 } })
      setSuppliers(res.data.suppliers || [])
    } catch {}
  }

  useEffect(() => { fetchRequisitions() }, [page])
  useEffect(() => { fetchSuppliers() }, [])

  const addItem = () => setForm(prev => ({
    ...prev, items: [...prev.items, { productName: '', quantity: 1, unit: 'pcs', estimatedUnitPrice: 0 }]
  }))

  const updateItem = (idx: number, field: string, value: any) => {
    const items = [...form.items]
    items[idx] = { ...items[idx], [field]: field === 'productName' || field === 'unit' ? value : Number(value) || 0 }
    setForm(prev => ({ ...prev, items }))
  }

  const removeItem = (idx: number) => setForm(prev => ({
    ...prev, items: prev.items.filter((_, i) => i !== idx)
  }))

  const handleSubmit = async () => {
    if (!form.supplierId || !form.items.length) { toast.error('Supplier and items required'); return }
    setSaving(true)
    try {
      await api.post('/client/requisitions', form)
      toast.success('Requisition submitted')
      setShowForm(false)
      resetForm()
      fetchRequisitions()
    } catch (err: any) { toast.error(err?.response?.data?.message || 'Failed') }
    finally { setSaving(false) }
  }

  const handleApprove = async (id: string) => {
    try {
      await api.put(`/client/requisitions/${id}/approve`)
      toast.success('Requisition approved')
      fetchRequisitions()
    } catch { toast.error('Failed to approve') }
  }

  const handleConvertToPO = async (id: string) => {
    try {
      await api.post(`/client/requisitions/${id}/convert-to-po`)
      toast.success('Converted to Purchase Order')
      fetchRequisitions()
    } catch { toast.error('Failed to convert') }
  }

  const resetForm = () => setForm({
    supplierId: '', items: [{ productName: '', quantity: 1, unit: 'pcs', estimatedUnitPrice: 0 }],
    reason: '', requestedBy: '', priority: 'medium', notes: ''
  })

  const columns = [
    { key: 'supplierName', header: 'Supplier', render: (r: any) => (
      <span className="font-medium text-gray-900 dark:text-gray-100 text-sm">{r.supplierName}</span>
    )},
    { key: 'items', header: 'Items', render: (r: any) => (
      <span className="text-sm text-gray-600 dark:text-gray-400">{r.items?.length || 0} items</span>
    )},
    { key: 'requestedBy', header: 'Requested By', render: (r: any) => (
      <span className="text-sm text-gray-600 dark:text-gray-400">{r.requestedBy || '—'}</span>
    )},
    { key: 'priority', header: 'Priority', render: (r: any) => (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
        r.priority === 'urgent' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
        r.priority === 'high' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' :
        r.priority === 'medium' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
        'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
      }`}>{r.priority}</span>
    )},
    { key: 'status', header: 'Status', render: (r: any) => (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
        r.status === 'approved' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
        r.status === 'rejected' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
        r.status === 'converted_to_po' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' :
        'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
      }`}>{r.status.replace(/_/g, ' ')}</span>
    )},
    { key: 'actions', header: '', className: 'text-right', render: (r: any) => (
      <div className="flex justify-end gap-1">
        {r.status === 'pending' && (
          <button onClick={() => handleApprove(r._id)} className="text-xs text-green-600 hover:text-green-700 px-2 py-1 rounded hover:bg-green-50 dark:hover:bg-green-900/20">
            <CheckCircle size={12} className="inline mr-1" />Approve
          </button>
        )}
        {r.status === 'approved' && (
          <button onClick={() => handleConvertToPO(r._id)} className="text-xs text-primary-600 hover:text-primary-700 px-2 py-1 rounded hover:bg-primary-50 dark:hover:bg-primary-900/20">
            <Truck size={12} className="inline mr-1" />Convert to PO
          </button>
        )}
      </div>
    )}
  ]

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <p className="text-sm text-gray-500 dark:text-gray-400">{pagination.total || requisitions.length} requisitions</p>
        <Button size="sm" onClick={() => { resetForm(); setShowForm(true) }}>
          <Plus size={14} className="mr-1" /> New Requisition
        </Button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        <Table columns={columns} data={requisitions} loading={loading} emptyMessage="No requisitions yet" />
      </div>

      {pagination.pages > 1 && (
        <div className="flex justify-center gap-2 mt-4">
          {Array.from({ length: pagination.pages }, (_, i) => (
            <button key={i} onClick={() => setPage(i + 1)} className={`px-3 py-1 rounded text-sm ${page === i + 1 ? 'bg-primary-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'}`}>{i + 1}</button>
          ))}
        </div>
      )}

      {/* Requisition Form Modal */}
      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="New Requisition">
        <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Supplier *</label>
            <select value={form.supplierId} onChange={e => setForm({ ...form, supplierId: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100">
              <option value="">Select supplier</option>
              {suppliers.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Items to Reorder</label>
            <div className="space-y-2">
              {form.items.map((item, idx) => (
                <div key={idx} className="flex gap-2 items-end bg-gray-50 dark:bg-gray-700/30 p-2 rounded-lg">
                  <div className="flex-1">
                    <Input placeholder="Product name" value={item.productName} onChange={e => updateItem(idx, 'productName', e.target.value)} />
                  </div>
                  <div className="w-16">
                    <Input type="number" placeholder="Qty" value={item.quantity} onChange={e => updateItem(idx, 'quantity', e.target.value)} />
                  </div>
                  <div className="w-24">
                    <Input type="number" step="0.01" placeholder="Est. price" value={item.estimatedUnitPrice} onChange={e => updateItem(idx, 'estimatedUnitPrice', e.target.value)} />
                  </div>
                  <button onClick={() => removeItem(idx)} className="text-red-500 hover:text-red-700 text-sm p-1">✕</button>
                </div>
              ))}
            </div>
            <button onClick={addItem} className="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 mt-2 font-medium">+ Add Item</button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input label="Requested By" value={form.requestedBy} onChange={e => setForm({ ...form, requestedBy: e.target.value })} placeholder="Your name" />
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Priority</label>
              <select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <Input label="Reason" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} placeholder="Why is this reorder needed?" />
          <Input label="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Additional notes" />

          <div className="flex gap-3 pt-2 border-t border-gray-100 dark:border-gray-700">
            <Button onClick={handleSubmit} loading={saving} className="flex-1">Submit Requisition</Button>
            <Button variant="outline" onClick={() => setShowForm(false)} className="flex-1">Cancel</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

// ==================== MAIN PAGE ====================
export default function SupplyChainPage() {
  const [active, setActive] = useState('pos')

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6">Supply Chain</h1>
      
      <div className="flex gap-1 mb-6 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActive(tab.key)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              active === tab.key
                ? 'border-primary-600 text-primary-600 dark:text-primary-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            <tab.icon size={14} /> {tab.label}
          </button>
        ))}
      </div>

      {active === 'pos' && <PurchaseOrdersTab />}
      {active === 'suppliers' && <SuppliersTab />}
      {active === 'requisitions' && <RequisitionsTab />}
    </div>
  )
}