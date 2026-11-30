import { ApiError, axiosInstance, type ApiResponse } from '../lib/api'

export interface ExportCsvFilters {
  startDate?: string
  endDate?: string
  type?: string
  accountId?: string
}

export interface ImportCsvErrorItem {
  row: number
  message: string
}

export interface ImportCsvResult {
  totalRows: number
  importedCount: number
  failedCount: number
  errors: ImportCsvErrorItem[]
}

const MAX_CSV_FILE_SIZE = 5 * 1024 * 1024 // 5 MB

/**
 * 1. exportTransactionsCsvApi(filters?):
 * Memanggil GET /exportImport/export dengan responseType: 'blob' dan memicu unduhan file CSV.
 */
export async function exportTransactionsCsvApi(filters?: ExportCsvFilters): Promise<void> {
  const cleanParams: Record<string, string> = {}
  if (filters) {
    for (const [key, val] of Object.entries(filters)) {
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        cleanParams[key] = String(val).trim()
      }
    }
  }

  try {
    const response = await axiosInstance.get<Blob>('/exportImport/export', {
      params: Object.keys(cleanParams).length > 0 ? cleanParams : undefined,
      responseType: 'blob',
    })

    const contentDisposition = response.headers['content-disposition'] as string | undefined
    let filename = ''
    if (contentDisposition) {
      const match = contentDisposition.match(/filename\*?=(?:UTF-8'')?["']?([^"';\n]+)["']?/i)
      if (match?.[1]) {
        filename = decodeURIComponent(match[1].trim())
      }
    }

    if (!filename) {
      const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
      filename = `fintrack-transactions-${dateStamp}.csv`
    }

    const blob =
      response.data instanceof Blob
        ? response.data
        : new Blob([response.data], { type: 'text/csv;charset=utf-8;' })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  } catch (error) {
    if (error instanceof ApiError && error.data instanceof Blob) {
      try {
        const text = await error.data.text()
        const parsed = JSON.parse(text) as { message?: string }
        if (parsed?.message) {
          throw new ApiError(parsed.message, error.statusCode, parsed)
        }
      } catch (parseErr) {
        if (parseErr instanceof ApiError) {
          throw parseErr
        }
      }
    }
    throw error
  }
}

/**
 * 2. importTransactionsCsvApi(file):
 * Mengunggah file CSV menggunakan FormData (key: 'file') ke POST /exportImport/import.
 */
export async function importTransactionsCsvApi(file: File): Promise<ImportCsvResult> {
  if (!file) {
    throw new Error('File CSV wajib dipilih')
  }

  if (!file.name.toLowerCase().endsWith('.csv')) {
    throw new Error('Hanya file dengan format .csv yang diperbolehkan')
  }

  if (file.size > MAX_CSV_FILE_SIZE) {
    throw new Error('Ukuran file terlalu besar. Maksimal ukuran file adalah 5MB')
  }

  const formData = new FormData()
  formData.append('file', file)

  const response = await axiosInstance.post<ApiResponse<ImportCsvResult>>(
    '/exportImport/import',
    formData,
  )

  return response.data.data
}
