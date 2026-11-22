import axios, { type AxiosRequestConfig } from 'axios'

export interface ApiResponse<T = unknown> {
  statusCode: number
  status: 'success' | 'failed'
  message: string
  data: T
}

export class ApiError extends Error {
  statusCode: number
  data?: unknown

  constructor(message: string, statusCode: number, data?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.statusCode = statusCode
    this.data = data
  }
}

export interface RequestOptions {
  params?: Record<string, string | number | boolean | undefined | null>
  headers?: Record<string, string>
  signal?: AbortSignal
}

const BASE_URL =
  (import.meta.env.VITE_BACKEND_URL as string | undefined)?.replace(/\/+$/, '') ||
  'http://localhost:3000/api/v1'

let unauthorizedHandler: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler
}

export const axiosInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
})

axiosInstance.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status ?? 0
      const responseData = error.response?.data as unknown

      if (status === 401) {
        if (unauthorizedHandler) {
          unauthorizedHandler()
        }
        window.dispatchEvent(new CustomEvent('auth:unauthorized'))
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
          window.history.replaceState(null, '', '/login')
        }
      }

      const errorMsg =
        responseData &&
        typeof responseData === 'object' &&
        'message' in responseData &&
        typeof (responseData as { message: unknown }).message === 'string'
          ? (responseData as { message: string }).message
          : error.message || `Request failed with status ${status}`

      return Promise.reject(new ApiError(errorMsg, status, responseData))
    }

    const fallbackMsg = error instanceof Error ? error.message : 'Unknown network error'
    return Promise.reject(new ApiError(fallbackMsg, 0))
  },
)

async function request<T>(
  endpoint: string,
  config: AxiosRequestConfig & {
    params?: Record<string, string | number | boolean | undefined | null>
  } = {},
): Promise<ApiResponse<T>> {
  const { params, headers, data, ...restConfig } = config

  const cleanParams: Record<string, string | number | boolean> = {}
  if (params) {
    for (const key of Object.keys(params)) {
      const value = params[key]
      if (value !== undefined && value !== null) {
        cleanParams[key] = value
      }
    }
  }

  const finalHeaders: Record<string, string> = { ...(headers as Record<string, string>) }
  if (!(data instanceof FormData) && data !== undefined && !finalHeaders['Content-Type']) {
    finalHeaders['Content-Type'] = 'application/json'
  }

  const response = await axiosInstance.request<ApiResponse<T>>({
    url: endpoint,
    data,
    params: Object.keys(cleanParams).length > 0 ? cleanParams : undefined,
    headers: finalHeaders,
    ...restConfig,
  })

  return response.data
}

export const api = {
  get: <T>(endpoint: string, options?: RequestOptions) =>
    request<T>(endpoint, { ...options, method: 'GET' }),

  post: <T>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    request<T>(endpoint, {
      ...options,
      method: 'POST',
      data: body,
    }),

  put: <T>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    request<T>(endpoint, {
      ...options,
      method: 'PUT',
      data: body,
    }),

  patch: <T>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    request<T>(endpoint, {
      ...options,
      method: 'PATCH',
      data: body,
    }),

  delete: <T>(endpoint: string, options?: RequestOptions) =>
    request<T>(endpoint, { ...options, method: 'DELETE' }),
}

export default api
