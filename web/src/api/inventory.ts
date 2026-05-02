import request from '@/utils/request'

export interface InventoryQuery {
  page?: number
  pageSize?: number
  keyword?: string
  warehouseId?: string
  categoryId?: string
}

export interface TransactionQuery {
  page?: number
  pageSize?: number
  materialId?: string
  warehouseId?: string
  type?: string
  startDate?: string
  endDate?: string
}

export const inventoryApi = {
  getList: (params: InventoryQuery) => {
    return request.get('/inventories', { params })
  },

  getByMaterial: (materialId: string) => {
    return request.get(`/inventories/material/${materialId}`)
  },

  getByWarehouse: (warehouseId: string, params?: { page?: number; pageSize?: number; keyword?: string }) => {
    return request.get(`/inventories/warehouse/${warehouseId}`, { params })
  },

  getTransactions: (params: TransactionQuery) => {
    return request.get('/inventories/transactions', { params })
  }
}
