import request from '@/utils/request'

export interface PurchaseReturnQuery {
  page?: number
  pageSize?: number
  keyword?: string
  status?: string
  orderId?: string
  warehouseId?: string
}

export interface PurchaseReturnItemForm {
  orderItemId: string
  quantity: number
  reason?: string
  remark?: string
  unitPrice?: number
  amount?: number
  selected?: boolean
  material?: any
  orderItem?: any
  inventoryQty?: number
}

export interface PurchaseReturnForm {
  id?: string
  orderId: string
  warehouseId: string
  items: PurchaseReturnItemForm[]
  returnDate?: string
  reason?: string
  remark?: string
}

export const purchaseReturnApi = {
  getList: (params: PurchaseReturnQuery) => {
    return request.get('/purchase-returns', { params })
  },

  getById: (id: string) => {
    return request.get(`/purchase-returns/${id}`)
  },

  create: (data: PurchaseReturnForm) => {
    return request.post('/purchase-returns', data)
  },

  confirm: (id: string) => {
    return request.post(`/purchase-returns/${id}/confirm`)
  },

  delete: (id: string) => {
    return request.delete(`/purchase-returns/${id}`)
  }
}
