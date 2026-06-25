import api from './api'

export const crmService = {
  getAll: async (params?: Record<string, any>) => {
    const { data } = await api.get('/client/crm', { params })
    return data
  },
  getStats: async () => {
    const { data } = await api.get('/client/crm/stats')
    return data
  },
  create: async (payload: Record<string, any>) => {
    const { data } = await api.post('/client/crm', payload)
    return data
  },
  update: async (id: string, payload: Record<string, any>) => {
    const { data } = await api.put(`/client/crm/${id}`, payload)
    return data
  },
  updateStage: async (id: string, stage: string) => {
    const { data } = await api.put(`/client/crm/${id}/stage`, { stage })
    return data
  },
  delete: async (id: string) => {
    const { data } = await api.delete(`/client/crm/${id}`)
    return data
  }
}