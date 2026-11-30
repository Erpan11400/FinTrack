import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Account, Category, FinanceData, Preset } from '../types'
import { FinanceContext, type FinanceContextValue } from './FinanceContext'
import { loadFinanceData, saveFinanceData } from '../lib/storage'
import { calculateAccountBalances } from '../lib/finance'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import {
  createAccountApi,
  createCategoryApi,
  createPresetApi,
  deletePresetApi,
  fetchAccounts,
  fetchCategories,
  fetchPresets,
  toggleAccountStatusApi,
  toggleCategoryStatusApi,
  updateAccountApi,
  updateCategoryApi,
  updatePresetApi,
} from '../actions/Master'
import {
  createTransactionApi,
  deleteTransactionApi,
  fetchRecentTransactions,
  runPresetTransactionApi,
  updateTransactionApi,
} from '../actions/Transaction'
import {
  exportTransactionsCsvApi,
  importTransactionsCsvApi,
} from '../actions/ExportImport'

let idCounter = 0
const uid = (prefix: string) => `${prefix}-${Date.now()}-${idCounter++}`

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<FinanceData>(() => ({
    ...loadFinanceData(),
    accounts: [],
    categories: [],
    presets: [],
  }))
  const { isAuthenticated } = useAuth()
  const { toast } = useToast()

  useEffect(() => {
    saveFinanceData(data)
  }, [data])

  useEffect(() => {
    if (!isAuthenticated) return

    let isMounted = true

    const loadData = async () => {
      let loadedAccounts: Account[] = []
      let loadedCategories: Category[] = []

      try {
        loadedAccounts = await fetchAccounts()
        if (isMounted) {
          setData((d) => ({ ...d, accounts: loadedAccounts }))
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal memuat data akun dari backend'
        toast(msg, 'error')
      }

      try {
        loadedCategories = await fetchCategories()
        if (isMounted) {
          setData((d) => ({ ...d, categories: loadedCategories }))
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal memuat data kategori dari backend'
        toast(msg, 'error')
      }

      try {
        const presets = await fetchPresets(loadedAccounts, loadedCategories)
        if (isMounted) {
          setData((d) => ({ ...d, presets }))
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal memuat data preset transaksi dari backend'
        toast(msg, 'error')
      }

      try {
        const recentTxs = await fetchRecentTransactions(loadedAccounts, loadedCategories)
        if (isMounted) {
          setData((d) => ({ ...d, transactions: recentTxs }))
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal memuat data transaksi dari backend'
        toast(msg, 'error')
      }
    }

    loadData()

    return () => {
      isMounted = false
    }
  }, [isAuthenticated, toast])

  const balances = useMemo(
    () => calculateAccountBalances(data.accounts, data.transactions),
    [data.accounts, data.transactions],
  )

  const addTransaction = useCallback<FinanceContextValue['addTransaction']>(
    async (tx, saveAsPreset) => {
      try {
        const res = await createTransactionApi(tx, saveAsPreset)
        const [freshTxs, freshPresets] = await Promise.all([
          fetchRecentTransactions(data.accounts, data.categories),
          saveAsPreset ? fetchPresets(data.accounts, data.categories) : Promise.resolve(data.presets),
        ])
        setData((d) => ({
          ...d,
          transactions: freshTxs,
          presets: freshPresets,
        }))
        toast(res.message || 'Transaksi Berhasil Disimpan!', 'success')
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal menyimpan transaksi'
        toast(msg, 'error')
      }
    },
    [data.accounts, data.categories, data.presets, toast],
  )

  const addTransactions = useCallback<FinanceContextValue['addTransactions']>((txs) => {
    setData((d) => ({
      ...d,
      transactions: [...txs.map((t) => ({ ...t, id: uid('imp') })), ...d.transactions],
    }))
  }, [])

  const updateTransaction = useCallback<FinanceContextValue['updateTransaction']>(
    async (tx) => {
      try {
        const res = await updateTransactionApi(tx.id, tx)
        const freshTxs = await fetchRecentTransactions(data.accounts, data.categories)
        setData((d) => ({ ...d, transactions: freshTxs }))
        toast(res.message || 'Transaksi Berhasil Diperbarui!', 'success')
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal memperbarui transaksi'
        toast(msg, 'error')
      }
    },
    [data.accounts, data.categories, toast],
  )

  const deleteTransaction = useCallback<FinanceContextValue['deleteTransaction']>(
    async (id: string) => {
      try {
        const res = await deleteTransactionApi(id)
        const freshTxs = await fetchRecentTransactions(data.accounts, data.categories)
        setData((d) => ({ ...d, transactions: freshTxs }))
        toast((res as { message?: string }).message || 'Transaksi Berhasil Dihapus', 'info')
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal menghapus transaksi'
        toast(msg, 'error')
      }
    },
    [data.accounts, data.categories, toast],
  )

  const runPreset = useCallback<FinanceContextValue['runPreset']>(
    async (p: Preset) => {
      try {
        const res = await runPresetTransactionApi(p.id)
        const freshTxs = await fetchRecentTransactions(data.accounts, data.categories)
        setData((d) => ({ ...d, transactions: freshTxs }))
        toast(res.message || `Preset "${p.name || p.label}" Berhasil Dieksekusi!`, 'success')
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal mengeksekusi preset'
        toast(msg, 'error')
      }
    },
    [data.accounts, data.categories, toast],
  )

  const addPreset = useCallback<FinanceContextValue['addPreset']>(
    async (preset) => {
      try {
        const res = await createPresetApi(preset)
        const freshPresets = await fetchPresets(data.accounts, data.categories)
        setData((d) => ({ ...d, presets: freshPresets }))
        toast((res as { message?: string }).message || 'Preset transaksi berhasil ditambahkan', 'success')
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal menambahkan preset transaksi'
        toast(msg, 'error')
      }
    },
    [data.accounts, data.categories, toast],
  )

  const updatePreset = useCallback<FinanceContextValue['updatePreset']>(
    async (preset) => {
      try {
        const res = await updatePresetApi(preset.id, preset)
        const freshPresets = await fetchPresets(data.accounts, data.categories)
        setData((d) => ({ ...d, presets: freshPresets }))
        toast((res as { message?: string }).message || 'Preset transaksi berhasil diperbarui', 'success')
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal memperbarui preset transaksi'
        toast(msg, 'error')
      }
    },
    [data.accounts, data.categories, toast],
  )

  const deletePreset = useCallback<FinanceContextValue['deletePreset']>(
    async (id) => {
      try {
        const res = await deletePresetApi(id)
        const freshPresets = await fetchPresets(data.accounts, data.categories)
        setData((d) => ({ ...d, presets: freshPresets }))
        toast((res as { message?: string }).message || 'Preset transaksi berhasil dihapus', 'info')
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal menghapus preset transaksi'
        toast(msg, 'error')
      }
    },
    [data.accounts, data.categories, toast],
  )

  const addCategory = useCallback<FinanceContextValue['addCategory']>(
    async (c) => {
      try {
        const res = await createCategoryApi(c)
        const freshCategories = await fetchCategories()
        setData((d) => ({ ...d, categories: freshCategories }))
        toast(res.message || 'Kategori berhasil ditambahkan', 'success')
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal menambahkan kategori'
        toast(msg, 'error')
      }
    },
    [toast],
  )

  const updateCategory = useCallback<FinanceContextValue['updateCategory']>(
    async (c) => {
      try {
        const existing = data.categories.find((cat) => cat.id === c.id)
        const isOnlyStatusChange =
          existing &&
          existing.active !== c.active &&
          existing.name === c.name &&
          existing.type === c.type &&
          existing.color === c.color

        if (isOnlyStatusChange) {
          const res = await toggleCategoryStatusApi(c.id, c.active)
          setData((d) => ({
            ...d,
            categories: d.categories.map((cat) => (cat.id === c.id ? { ...cat, active: c.active } : cat)),
          }))
          const action = c.active ? 'diaktifkan' : 'dinonaktifkan'
          toast(res.message || `Kategori ${c.name} berhasil ${action}`, 'success')
        } else {
          const res = await updateCategoryApi(c.id, c)
          const freshCategories = await fetchCategories()
          setData((d) => ({ ...d, categories: freshCategories }))
          toast(res.message || 'Kategori berhasil diperbarui!', 'success')
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal memperbarui kategori'
        toast(msg, 'error')
      }
    },
    [data.categories, toast],
  )

  const toggleCategoryStatus = useCallback(
    async (id: string, isActive: boolean) => {
      try {
        const existing = data.categories.find((cat) => cat.id === id)
        const res = await toggleCategoryStatusApi(id, isActive)
        setData((d) => ({
          ...d,
          categories: d.categories.map((cat) => (cat.id === id ? { ...cat, active: isActive } : cat)),
        }))
        const name = existing?.name ?? 'Kategori'
        const action = isActive ? 'diaktifkan' : 'dinonaktifkan'
        toast(res.message || `Kategori ${name} berhasil ${action}`, 'success')
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal mengubah status kategori'
        toast(msg, 'error')
      }
    },
    [data.categories, toast],
  )

  const addAccount = useCallback<FinanceContextValue['addAccount']>(
    async (a) => {
      try {
        const res = await createAccountApi(a)
        const freshAccounts = await fetchAccounts()
        setData((d) => ({ ...d, accounts: freshAccounts }))
        toast(res.message || 'Akun berhasil ditambahkan', 'success')
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal menambahkan akun'
        toast(msg, 'error')
      }
    },
    [toast],
  )

  const updateAccount = useCallback<FinanceContextValue['updateAccount']>(
    async (a) => {
      try {
        const existing = data.accounts.find((acc) => acc.id === a.id)
        const isOnlyStatusChange =
          existing &&
          existing.active !== a.active &&
          existing.name === a.name &&
          existing.type === a.type &&
          existing.initialBalance === a.initialBalance &&
          existing.color === a.color &&
          existing.icon === a.icon

        if (isOnlyStatusChange) {
          const res = await toggleAccountStatusApi(a.id, a.active)
          setData((d) => ({
            ...d,
            accounts: d.accounts.map((acc) => (acc.id === a.id ? { ...acc, active: a.active } : acc)),
          }))
          const action = a.active ? 'diaktifkan' : 'dinonaktifkan'
          toast(res.message || `Akun ${a.name} berhasil ${action}`, 'success')
        } else {
          const res = await updateAccountApi(a.id, a)
          const freshAccounts = await fetchAccounts()
          setData((d) => ({ ...d, accounts: freshAccounts }))
          toast(res.message || 'Akun berhasil diperbarui!', 'success')
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal memperbarui akun'
        toast(msg, 'error')
      }
    },
    [data.accounts, toast],
  )

  const toggleAccountStatus = useCallback(
    async (id: string, isActive: boolean) => {
      try {
        const existing = data.accounts.find((acc) => acc.id === id)
        const res = await toggleAccountStatusApi(id, isActive)
        setData((d) => ({
          ...d,
          accounts: d.accounts.map((acc) => (acc.id === id ? { ...acc, active: isActive } : acc)),
        }))
        const name = existing?.name ?? 'Akun'
        const action = isActive ? 'diaktifkan' : 'dinonaktifkan'
        toast(res.message || `Akun ${name} berhasil ${action}`, 'success')
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal mengubah status akun'
        toast(msg, 'error')
      }
    },
    [data.accounts, toast],
  )

  const exportTransactionsCsv = useCallback<FinanceContextValue['exportTransactionsCsv']>(
    async (filters) => {
      try {
        await exportTransactionsCsvApi(filters)
        toast('Data transaksi berhasil diekspor ke CSV', 'success')
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal mengekspor data transaksi ke CSV'
        toast(msg, 'error')
      }
    },
    [toast],
  )

  const importTransactionsCsv = useCallback<FinanceContextValue['importTransactionsCsv']>(
    async (file: File) => {
      try {
        const result = await importTransactionsCsvApi(file)
        if (result.importedCount > 0) {
          const freshTxs = await fetchRecentTransactions(data.accounts, data.categories)
          setData((d) => ({ ...d, transactions: freshTxs }))
        }

        if (result.failedCount === 0 && result.importedCount > 0) {
          toast(
            `Berhasil mengimpor ${result.importedCount} dari ${result.totalRows} transaksi`,
            'success',
          )
        } else if (result.importedCount > 0 && result.failedCount > 0) {
          toast(
            `${result.importedCount} transaksi berhasil diimpor, ${result.failedCount} baris gagal`,
            'warning',
          )
        } else if (result.totalRows === 0) {
          toast('File CSV tidak memiliki baris data transaksi', 'warning')
        } else {
          toast(`Gagal mengimpor ${result.failedCount} baris transaksi`, 'error')
        }

        return result
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal mengimpor file CSV'
        toast(msg, 'error')
        return null
      }
    },
    [data.accounts, data.categories, toast],
  )

  const value: FinanceContextValue = {
    ...data,
    balances,
    addTransaction,
    addTransactions,
    updateTransaction,
    deleteTransaction,
    runPreset,
    addPreset,
    updatePreset,
    deletePreset,
    addCategory,
    updateCategory,
    toggleCategoryStatus,
    addAccount,
    updateAccount,
    toggleAccountStatus,
    exportTransactionsCsv,
    importTransactionsCsv,
  }

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
}

