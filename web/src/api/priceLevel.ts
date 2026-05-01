import request from '@/utils/request'

export interface PriceLevelQuery {
  page?: number
  pageSize?: number
  keyword?: string
  status?: boolean
}

export interface PriceLevelForm {
  id?: string
  name?: string
  code?: string
  description?: string
  isDefault?: boolean
  status?: boolean
}

export interface MaterialPriceForm {
  materialId: string
  salePrice: number
  minQuantity?: number
  status?: boolean
}

export const priceLevelApi = {
  getList: (params: PriceLevelQuery) => {
    return request.get('/price-levels', { params })
  },

  getById: (id: string) => {
    return request.get(`/price-levels/${id}`)
  },

  create: (data: PriceLevelForm) => {
    return request.post('/price-levels', data)
  },

  update: (id: string, data: PriceLevelForm) => {
    return request.put(`/price-levels/${id}`, data)
  },

  delete: (id: string) => {
    return request.delete(`/price-levels/${id}`)
  },

  addMaterial: (priceLevelId: string, data: MaterialPriceForm) => {
    return request.post(`/price-levels/${priceLevelId}/materials`, data)
  },

  updateMaterial: (priceLevelId: string, materialId: string, data: Partial<MaterialPriceForm>) => {
    return request.put(`/price-levels/${priceLevelId}/materials/${materialId}`, data)
  },

  deleteMaterial: (priceLevelId: string, materialId: string) => {
    return request.delete(`/price-levels/${priceLevelId}/materials/${materialId}`)
  }
}
