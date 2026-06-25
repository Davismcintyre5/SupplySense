import api from './api'

export const communicationsService = {
  getAll: async (params?: Record<string, any>) => {
    const { data } = await api.get('/client/communications', { params })
    return data
  },
  create: async (payload: Record<string, any>) => {
    const { data } = await api.post('/client/communications', payload)
    return data
  },
  update: async (id: string, payload: Record<string, any>) => {
    const { data } = await api.put(`/client/communications/${id}`, payload)
    return data
  },
  delete: async (id: string) => {
    const { data } = await api.delete(`/client/communications/${id}`)
    return data
  },
  send: async (id: string, email: string) => {
    const { data } = await api.post(`/client/communications/${id}/send`, { email })
    return data
  }
}