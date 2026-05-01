import axios from 'axios'
import { ApiResponse } from './api'

declare module 'axios' {
  interface AxiosInstance {
    get<T = ApiResponse>(url: string, config?: AxiosRequestConfig): Promise<T>
    post<T = ApiResponse>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T>
    put<T = ApiResponse>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T>
    delete<T = ApiResponse>(url: string, config?: AxiosRequestConfig): Promise<T>
    patch<T = ApiResponse>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T>
  }
}
