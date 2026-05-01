import request from '@/utils/request'

export interface InventoryAlertQuery {
  page?: number
  pageSize?: number
  isResolved?: boolean
  type?: string
  warehouseId?: string
}

export interface BatchResolveForm {
  ids: string[]
  remark?: string
}

export interface UsageAnalysisQuery {
  materialId?: string
  warehouseId?: string
  days?: number
}

export const inventoryAlertApi = {
  getList: (params: InventoryAlertQuery) => {
    return request.get('/inventory-alerts', { params })
  },

  getSummary: () => {
    return request.get('/inventory-alerts/summary')
  },

  resolve: (id: string, data?: { remark?: string }) => {
    return request.post(`/inventory-alerts/${id}/resolve`, data)
  },

  batchResolve: (data: BatchResolveForm) => {
    return request.post('/inventory-alerts/batch-resolve', data)
  },

  checkLowStock: () => {
    return request.post('/inventory-alerts/check-low-stock')
  },

  getUsageAnalysis: (params?: UsageAnalysisQuery) => {
    return request.get('/inventory-alerts/usage-analysis', { params })
  }
}
