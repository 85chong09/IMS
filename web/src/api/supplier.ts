import request from '@/utils/request'

export interface SupplierQuery {
  page?: number
  pageSize?: number
  keyword?: string
  status?: boolean
}

export interface SupplierForm {
  id?: string
  name?: string
  code?: string
  contact?: string
  phone?: string
  email?: string
  address?: string
  bankName?: string
  bankAccount?: string
  taxNumber?: string
  rating?: number
  status?: boolean
  description?: string
}

export interface SupplierMaterialForm {
  materialId: string
  purchasePrice: number
  minOrderQty?: number
  leadTime?: number
  status?: boolean
}

export const supplierApi = {
  getList: (params: SupplierQuery) => {
    return request.get('/suppliers', { params })
  },

  getAll: () => {
    return request.get('/suppliers/all')
  },

  getById: (id: string) => {
    return request.get(`/suppliers/${id}`)
  },

  create: (data: SupplierForm) => {
    return request.post('/suppliers', data)
  },

  update: (id: string, data: SupplierForm) => {
    return request.put(`/suppliers/${id}`, data)
  },

  delete: (id: string) => {
    return request.delete(`/suppliers/${id}`)
  },

  addMaterial: (supplierId: string, data: SupplierMaterialForm) => {
    return request.post(`/suppliers/${supplierId}/materials`, data)
  },

  updateMaterial: (supplierId: string, materialId: string, data: Partial<SupplierMaterialForm>) => {
    return request.put(`/suppliers/${supplierId}/materials/${materialId}`, data)
  },

  deleteMaterial: (supplierId: string, materialId: string) => {
    return request.delete(`/suppliers/${supplierId}/materials/${materialId}`)
  }
}
