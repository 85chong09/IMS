import request from '@/utils/request'

export interface PurchaseOrderQuery {
  page?: number
  pageSize?: number
  keyword?: string
  status?: string
  supplierId?: string
  startDate?: string
  endDate?: string
}

export interface PurchaseOrderItemForm {
  materialId: string
  quantity: number
  unitPrice: number
  remark?: string
  amount?: number
  material?: any
  selected?: boolean
}

export interface PurchaseOrderForm {
  id?: string
  supplierId?: string
  warehouseId?: string
  items?: PurchaseOrderItemForm[]
  shippingDate?: string
  estimatedArrivalDate?: string
  logisticsCompany?: string
  trackingNo?: string
  remark?: string
  status?: string
}

export interface ShipOrderForm {
  logisticsCompany?: string
  trackingNo?: string
  shippingDate?: string
}

export const purchaseOrderApi = {
  getList: (params: PurchaseOrderQuery) => {
    return request.get('/purchase-orders', { params })
  },

  getById: (id: string) => {
    return request.get(`/purchase-orders/${id}`)
  },

  create: (data: PurchaseOrderForm) => {
    return request.post('/purchase-orders', data)
  },

  update: (id: string, data: PurchaseOrderForm) => {
    return request.put(`/purchase-orders/${id}`, data)
  },

  submit: (id: string) => {
    return request.post(`/purchase-orders/${id}/submit`)
  },

  ship: (id: string, data: ShipOrderForm) => {
    return request.post(`/purchase-orders/${id}/ship`, data)
  },

  delete: (id: string) => {
    return request.delete(`/purchase-orders/${id}`)
  }
}
