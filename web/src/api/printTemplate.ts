import request from '@/utils/request'

export interface PrintTemplateQuery {
  page?: number
  pageSize?: number
  type?: string
}

export interface PrintTemplateForm {
  name?: string
  type?: string
  content?: string
  logo?: string
  isDefault?: boolean
}

export const printTemplateApi = {
  getList: (params: PrintTemplateQuery) => {
    return request.get('/print-templates', { params })
  },

  getById: (id: string) => {
    return request.get(`/print-templates/${id}`)
  },

  create: (data: PrintTemplateForm) => {
    return request.post('/print-templates', data)
  },

  update: (id: string, data: PrintTemplateForm) => {
    return request.put(`/print-templates/${id}`, data)
  },

  delete: (id: string) => {
    return request.delete(`/print-templates/${id}`)
  }
}
