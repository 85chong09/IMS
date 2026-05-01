import request from '@/utils/request'

export interface PurchaseReceiptQuery {
  page?: number
  pageSize?: number
  keyword?: string
  status?: string
  orderId?: string
  warehouseId?: string
}

export interface PurchaseReceiptItemForm {
  orderItemId: string
  quantity: number
  remark?: string
  unitPrice?: number
  amount?: number
  selected?: boolean
  material?: any
  orderItem?: any
}

export interface PurchaseReceiptForm {
  id?: string
  orderId: string
  warehouseId: string
  items: PurchaseReceiptItemForm[]
  receiptDate?: string
  remark?: string
}

export const purchaseReceiptApi = {
  getList: (params: PurchaseReceiptQuery) => {
    return request.get('/purchase-receipts', { params })
  },

  getById: (id: string) => {
    return request.get(`/purchase-receipts/${id}`)
  },

  create: (data: PurchaseReceiptForm) => {
    return request.post('/purchase-receipts', data)
  },

  confirm: (id: string) => {
    return request.post(`/purchase-receipts/${id}/confirm`)
  },

  delete: (id: string) => {
    return request.delete(`/purchase-receipts/${id}`)
  }
}
