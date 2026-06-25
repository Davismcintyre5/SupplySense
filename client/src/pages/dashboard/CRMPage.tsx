import { useState, useEffect, useCallback } from 'react'
import { crmService } from '../../services/crmService'
import { useAuthStore } from '../../store/authStore'
import Button from '../../components/common/Button'
import Modal from '../../components/common/Modal'
import Input from '../../components/common/Input'
import { formatCurrency } from '../../utils/helpers'
import { Plus, Edit3, Trash2, Mail, Phone, Building2, Users, DollarSign, TrendingUp, Target, ChevronLeft, ChevronRight } from 'lucide-react'
import toast from 'react-hot-toast'

const stages = [
  { key: 'lead', label: 'Lead', dot: 'bg-gray-400' },
  { key: 'qualified', label: 'Qualified', dot: 'bg-blue-500' },
  { key: 'proposal', label: 'Proposal', dot: 'bg-amber-500' },
  { key: 'negotiation', label: 'Negotiation', dot: 'bg-purple-500' },
  { key: 'won', label: 'Won', dot: 'bg-green-500' },
  { key: 'lost', label: 'Lost', dot: 'bg-red-500' },
]

export default function CRMPage() {
  const organization = useAuthStore((state) => state.organization)
  const isERP = organization?.mode === 'erp'

  const [leads, setLeads] = useState<any[]>([])
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editLead, setEditLead] = useState<any>(null)
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', company: '', stage: 'lead', value: '', source: 'other', notes: '' })
  const [saving, setSaving] = useState(false)
  const [draggedLead, setDraggedLead] = useState<any>(null)
  const [activeStageIndex, setActiveStageIndex] = useState(0)

  const fetch = useCallback(async () => {
    setLoading(true)
    try {
      const [leadsRes, statsRes] = await Promise.all([crmService.getAll(), crmService.getStats()])
      setLeads(leadsRes.leads || [])
      setStats(statsRes)
    } catch (err) { toast.error('Failed to load') }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetch() }, [fetch])

  const handleCreate = async () => {
    if (!form.firstName || !form.lastName) { toast.error('Name required'); return }
    setSaving(true)
    try { await crmService.create({ ...form, value: parseFloat(form.value) || 0 }); toast.success('Lead created'); setShowForm(false); fetch() }
    catch (err) { toast.error('Failed') }
    finally { setSaving(false) }
  }

  const handleUpdate = async () => {
    setSaving(true)
    try { await crmService.update(editLead._id, { ...form, value: parseFloat(form.value) || 0 }); toast.success('Updated'); setShowForm(false); setEditLead(null); fetch() }
    catch (err) { toast.error('Failed') }
    finally { setSaving(false) }
  }

  const handleDelete = async (id: string) => {
    try { await crmService.delete(id); toast.success('Deleted'); fetch() }
    catch (err) { toast.error('Failed') }
  }

  const handleDragStart = (lead: any) => setDraggedLead(lead)
  const handleDragOver = (e: React.DragEvent) => e.preventDefault()
  const handleDrop = async (stage: string) => {
    if (!draggedLead || draggedLead.stage === stage) return
    try { await crmService.updateStage(draggedLead._id, stage); toast.success(`Moved to ${stage}`); fetch() }
    catch (err) { toast.error('Failed') }
    setDraggedLead(null)
  }

  const leadsByStage = (stage: string) => leads.filter(l => l.stage === stage)
  const stageValue = (stage: string) => leadsByStage(stage).reduce((s, l) => s + (l.value || 0), 0)

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">CRM Pipeline</h1>
          {isERP && <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">Synced from ERP</p>}
          <p className="text-sm text-gray-500 dark:text-gray-400">{leads.length} leads · {stats?.conversionRate || 0}% conversion</p>
        </div>
        {!isERP && (
          <Button onClick={() => { setEditLead(null); setForm({ firstName: '', lastName: '', email: '', phone: '', company: '', stage: 'lead', value: '', source: 'other', notes: '' }); setShowForm(true) }}>
            <Plus size={16} className="mr-1" /> Add Lead
          </Button>
        )}
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 flex items-center gap-3">
            <Users size={20} className="text-primary-500" />
            <div><p className="text-xs text-gray-500 dark:text-gray-400">Total</p><p className="text-lg font-bold text-gray-900 dark:text-gray-100">{stats.total}</p></div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 flex items-center gap-3">
            <DollarSign size={20} className="text-green-500" />
            <div><p className="text-xs text-gray-500 dark:text-gray-400">Pipeline</p><p className="text-lg font-bold text-gray-900 dark:text-gray-100">{formatCurrency(stats.totalValue)}</p></div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 flex items-center gap-3">
            <TrendingUp size={20} className="text-green-500" />
            <div><p className="text-xs text-gray-500 dark:text-gray-400">Won</p><p className="text-lg font-bold text-gray-900 dark:text-gray-100">{formatCurrency(stats.wonValue)}</p></div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 flex items-center gap-3">
            <Target size={20} className="text-primary-500" />
            <div><p className="text-xs text-gray-500 dark:text-gray-400">Conversion</p><p className="text-lg font-bold text-gray-900 dark:text-gray-100">{stats.conversionRate}%</p></div>
          </div>
        </div>
      )}

      {/* Mobile Stage Navigator */}
      <div className="flex items-center justify-between mb-3 lg:hidden">
        <button onClick={() => setActiveStageIndex(Math.max(0, activeStageIndex - 1))} disabled={activeStageIndex === 0} className="p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 disabled:opacity-50">
          <ChevronLeft size={16} className="text-gray-600 dark:text-gray-400" />
        </button>
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${stages[activeStageIndex].dot}`} />
          <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{stages[activeStageIndex].label}</span>
          <span className="text-xs text-gray-400">({leadsByStage(stages[activeStageIndex].key).length})</span>
        </div>
        <button onClick={() => setActiveStageIndex(Math.min(stages.length - 1, activeStageIndex + 1))} disabled={activeStageIndex === stages.length - 1} className="p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 disabled:opacity-50">
          <ChevronRight size={16} className="text-gray-600 dark:text-gray-400" />
        </button>
      </div>

      {/* Desktop Pipeline */}
      <div className="hidden lg:grid lg:grid-cols-6 gap-3">
        {stages.map(stage => (
          <div key={stage.key} className="flex flex-col bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden" onDragOver={handleDragOver} onDrop={() => handleDrop(stage.key)}>
            <div className="px-3 py-2.5 border-b border-gray-100 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${stage.dot}`} />
                  <span className="text-xs font-semibold text-gray-900 dark:text-gray-100 truncate">{stage.label}</span>
                  <span className="text-xs text-gray-400">{leadsByStage(stage.key).length}</span>
                </div>
                {stageValue(stage.key) > 0 && <span className="text-[10px] text-gray-400 ml-1 flex-shrink-0">{formatCurrency(stageValue(stage.key))}</span>}
              </div>
            </div>
            <div className="flex-1 p-2 space-y-1.5 overflow-y-auto" style={{ minHeight: '40vh', maxHeight: '55vh' }}>
              {leadsByStage(stage.key).map(lead => (
                <div key={lead._id} className="bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-700 rounded-lg p-2.5 cursor-pointer hover:shadow-md transition-shadow" draggable onDragStart={() => handleDragStart(lead)}>
                  <div className="flex justify-between items-start mb-1">
                    <p className="text-xs font-medium text-gray-900 dark:text-gray-100 truncate">{lead.firstName} {lead.lastName}</p>
                    {!isERP && (
                      <div className="flex gap-0.5 ml-1 flex-shrink-0">
                        <button onClick={() => { setEditLead(lead); setForm({ firstName: lead.firstName, lastName: lead.lastName, email: lead.email || '', phone: lead.phone || '', company: lead.company || '', stage: lead.stage, value: String(lead.value || ''), source: lead.source || 'other', notes: lead.notes || '' }); setShowForm(true) }} className="p-0.5 text-gray-400 hover:text-primary-500 rounded"><Edit3 size={10} /></button>
                        <button onClick={() => handleDelete(lead._id)} className="p-0.5 text-gray-400 hover:text-red-500 rounded"><Trash2 size={10} /></button>
                      </div>
                    )}
                  </div>
                  {lead.company && <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 truncate"><Building2 size={9} /> {lead.company}</div>}
                  {lead.email && <div className="flex items-center gap-1 text-xs text-gray-400 truncate"><Mail size={9} /> {lead.email}</div>}
                  {lead.phone && <div className="flex items-center gap-1 text-xs text-gray-400"><Phone size={9} /> {lead.phone}</div>}
                  {lead.value > 0 && <p className="text-xs font-semibold text-primary-600 dark:text-primary-400 mt-1.5 pt-1.5 border-t border-gray-200 dark:border-gray-600">{formatCurrency(lead.value)}</p>}
                </div>
              ))}
              {leadsByStage(stage.key).length === 0 && (
                <div className="text-center py-6 text-gray-400 dark:text-gray-500 text-xs">No leads</div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Mobile Pipeline */}
      <div className="lg:hidden">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${stages[activeStageIndex].dot}`} />
              <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{stages[activeStageIndex].label}</span>
              <span className="text-xs text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-full">{leadsByStage(stages[activeStageIndex].key).length}</span>
            </div>
            {stageValue(stages[activeStageIndex].key) > 0 && <span className="text-xs text-gray-400">{formatCurrency(stageValue(stages[activeStageIndex].key))}</span>}
          </div>
          <div className="p-3 space-y-2" style={{ minHeight: '40vh', maxHeight: '60vh', overflowY: 'auto' }}>
            {leadsByStage(stages[activeStageIndex].key).map(lead => (
              <div key={lead._id} className="bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-700 rounded-lg p-3">
                <div className="flex justify-between items-start mb-2">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{lead.firstName} {lead.lastName}</p>
                  {!isERP && (
                    <div className="flex gap-0.5">
                      <button onClick={() => { setEditLead(lead); setForm({ firstName: lead.firstName, lastName: lead.lastName, email: lead.email || '', phone: lead.phone || '', company: lead.company || '', stage: lead.stage, value: String(lead.value || ''), source: lead.source || 'other', notes: lead.notes || '' }); setShowForm(true) }} className="p-1 text-gray-400 hover:text-primary-500"><Edit3 size={11} /></button>
                      <button onClick={() => handleDelete(lead._id)} className="p-1 text-gray-400 hover:text-red-500"><Trash2 size={11} /></button>
                    </div>
                  )}
                </div>
                {lead.company && <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mb-1"><Building2 size={10} /> {lead.company}</div>}
                <div className="flex items-center gap-3 text-xs text-gray-400">
                  {lead.email && <span className="flex items-center gap-1"><Mail size={10} /> {lead.email}</span>}
                  {lead.phone && <span className="flex items-center gap-1"><Phone size={10} /> {lead.phone}</span>}
                </div>
                {lead.value > 0 && <p className="text-xs font-semibold text-primary-600 dark:text-primary-400 mt-2 pt-2 border-t border-gray-200 dark:border-gray-600">{formatCurrency(lead.value)}</p>}
              </div>
            ))}
            {leadsByStage(stages[activeStageIndex].key).length === 0 && (
              <div className="text-center py-8 text-gray-400 dark:text-gray-500 text-sm">No leads in this stage</div>
            )}
          </div>
        </div>

        <div className="flex justify-center gap-1.5 mt-4">
          {stages.map((stage, index) => (
            <button key={stage.key} onClick={() => setActiveStageIndex(index)} className={`h-2 rounded-full transition-all ${index === activeStageIndex ? 'bg-primary-500 w-6' : 'bg-gray-300 dark:bg-gray-600 w-2'}`} />
          ))}
        </div>
      </div>

      {/* Modal - only rendered when not ERP */}
      {!isERP && (
        <Modal isOpen={showForm} onClose={() => { setShowForm(false); setEditLead(null) }} title={editLead ? 'Edit Lead' : 'New Lead'}>
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-2 gap-3">
              <Input label="First Name *" value={form.firstName} onChange={e => setForm({ ...form, firstName: e.target.value })} required />
              <Input label="Last Name *" value={form.lastName} onChange={e => setForm({ ...form, lastName: e.target.value })} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              <Input label="Phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Company" value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} />
              <Input label="Deal Value" type="number" value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Stage</label>
                <select value={form.stage} onChange={e => setForm({ ...form, stage: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100">
                  {stages.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Source</label>
                <select value={form.source} onChange={e => setForm({ ...form, source: e.target.value })} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100">
                  <option value="website">Website</option>
                  <option value="referral">Referral</option>
                  <option value="social">Social Media</option>
                  <option value="email">Email Campaign</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
            <Input label="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Add any notes..." />
            <div className="flex gap-3 pt-2 border-t border-gray-100 dark:border-gray-700">
              <Button onClick={editLead ? handleUpdate : handleCreate} loading={saving} className="flex-1">
                {editLead ? 'Update Lead' : 'Create Lead'}
              </Button>
              <Button variant="outline" onClick={() => { setShowForm(false); setEditLead(null) }} className="flex-1">
                Cancel
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}