import request from '@/utils/request'

export interface MaterialQuery {
  page?: number
  pageSize?: number
  keyword?: string
  categoryId?: string
}

export interface MaterialForm {
  name?: string
  code?: string
  spec?: string
  unit?: string
  barcode?: string
  image?: string
  categoryId?: string | null
  purchasePrice?: number
  salePrice?: number
  minStock?: number
  maxStock?: number
  description?: string
  status?: boolean
}

export const materialApi = {
  getList: (params: MaterialQuery) => {
    return request.get('/materials', { params })
  },

  getById: (id: string) => {
    return request.get(`/materials/${id}`)
  },

  create: (data: MaterialForm) => {
    return request.post('/materials', data)
  },

  update: (id: string, data: MaterialForm) => {
    return request.put(`/materials/${id}`, data)
  },

  delete: (id: string) => {
    return request.delete(`/materials/${id}`)
  }
}
