import request from '@/utils/request'

export interface StoreQuery {
  page?: number
  pageSize?: number
  keyword?: string
}

export interface StoreForm {
  name?: string
  code?: string
  contact?: string
  phone?: string
  address?: string
  scale?: string
  description?: string
  status?: boolean
}

export const storeApi = {
  getList: (params: StoreQuery) => {
    return request.get('/stores', { params })
  },

  getAll: () => {
    return request.get('/stores/all')
  },

  getById: (id: string) => {
    return request.get(`/stores/${id}`)
  },

  create: (data: StoreForm) => {
    return request.post('/stores', data)
  },

  update: (id: string, data: StoreForm) => {
    return request.put(`/stores/${id}`, data)
  },

  delete: (id: string) => {
    return request.delete(`/stores/${id}`)
  }
}
