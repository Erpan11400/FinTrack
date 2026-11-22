import type { Account, Category, FinanceData, Preset } from '../types'

export const DEFAULT_ACCOUNTS: Account[] = []

export const DEFAULT_CATEGORIES: Category[] = []

export const DEFAULT_PRESETS: Preset[] = []

export function createDefaultData(): FinanceData {
  return {
    accounts: structuredClone(DEFAULT_ACCOUNTS),
    categories: structuredClone(DEFAULT_CATEGORIES),
    presets: structuredClone(DEFAULT_PRESETS),
    transactions: [],
  }
}

