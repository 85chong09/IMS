export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  total?: number
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  total: number
  page: number
  pageSize: number
}
