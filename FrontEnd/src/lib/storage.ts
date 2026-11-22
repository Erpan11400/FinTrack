import type { FinanceData } from '../types'
import { createDefaultData } from './defaults'

const STORAGE_KEY = 'dompetku_state'

export function loadFinanceData(): FinanceData {
  const defaults = createDefaultData()
  const saved = localStorage.getItem(STORAGE_KEY)
  if (!saved) return defaults
  try {
    JSON.parse(saved)
    return {
      accounts: [],
      categories: [],
      presets: [],
      transactions: [],
    }
  } catch {
    return defaults
  }
}

export function saveFinanceData(data: FinanceData) {
  // Eliminasi properti accounts, categories, presets, dan transactions agar tidak lagi disimpan di localStorage
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { accounts: _, categories: __, presets: ___, transactions: ____, ...dataToSave } = data
  localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave))
}

export function clearFinanceData() {
  localStorage.removeItem(STORAGE_KEY)
}

