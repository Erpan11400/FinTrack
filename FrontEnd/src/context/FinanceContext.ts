import { createContext } from 'react'
import type { Account, Category, FinanceData, Preset, Transaction } from '../types'
import type { ExportCsvFilters, ImportCsvResult } from '../actions/ExportImport'

export interface FinanceContextValue extends FinanceData {
  balances: Record<string, number>
  addTransaction: (tx: Omit<Transaction, 'id'>, saveAsPreset?: boolean) => void | Promise<void>
  addTransactions: (txs: Omit<Transaction, 'id'>[]) => void | Promise<void>
  updateTransaction: (tx: Transaction) => void | Promise<void>
  deleteTransaction: (id: string) => void | Promise<void>
  runPreset: (preset: Preset) => void | Promise<void>
  addPreset: (preset: Omit<Preset, 'id'>) => void | Promise<void>
  updatePreset: (preset: Preset) => void | Promise<void>
  deletePreset: (id: string) => void | Promise<void>
  addCategory: (c: Omit<Category, 'id'>) => void | Promise<void>
  updateCategory: (c: Category) => void | Promise<void>
  toggleCategoryStatus?: (id: string, isActive: boolean) => void | Promise<void>
  addAccount: (a: Omit<Account, 'id'>) => void | Promise<void>
  updateAccount: (a: Account) => void | Promise<void>
  toggleAccountStatus?: (id: string, isActive: boolean) => void | Promise<void>
  exportTransactionsCsv: (filters?: ExportCsvFilters) => Promise<void>
  importTransactionsCsv: (file: File) => Promise<ImportCsvResult | null>
}

export const FinanceContext = createContext<FinanceContextValue | null>(null)

