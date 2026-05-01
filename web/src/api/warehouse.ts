import request from '@/utils/request'

export interface WarehouseQuery {
  page?: number
  pageSize?: number
  keyword?: string
}

export interface WarehouseForm {
  name?: string
  code?: string
  manager?: string
  phone?: string
  address?: string
  size?: number
  description?: string
  status?: boolean
}

export const warehouseApi = {
  getList: (params: WarehouseQuery) => {
    return request.get('/warehouses', { params })
  },

  getAll: () => {
    return request.get('/warehouses/all')
  },

  getById: (id: string) => {
    return request.get(`/warehouses/${id}`)
  },

  create: (data: WarehouseForm) => {
    return request.post('/warehouses', data)
  },

  update: (id: string, data: WarehouseForm) => {
    return request.put(`/warehouses/${id}`, data)
  },

  delete: (id: string) => {
    return request.delete(`/warehouses/${id}`)
  }
}
