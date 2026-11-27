import api, { type ApiResponse } from '../lib/api'
import type { Account, Category, Transaction, TxType } from '../types'
import { backendTxTypeToFrontend, frontendTxTypeToBackend, type BackendTxType } from './Master'

export interface BackendTransactionItem {
  id: string
  type: BackendTxType | string
  amount: number
  raw_expression?: string | null
  account_id?: string | null
  accountName?: string | null
  destination_account_id?: string | null
  admin_fee?: number
  category_id?: string | null
  categoryName?: string | null
  desc?: string
  date: string
}

export interface LedgerTransactionItem {
  id: string
  date: string
  description: string
  type: BackendTxType | string
  raw_expression?: string | null
  account_id?: string | null
  destination_account_id?: string | null
  category: {
    id: string
    name: string
  } | null
  amount_in: number
  amount_out: number
  fee: number
  running_balance: number
}

export interface LedgerResponse {
  account: {
    id: string
    name: string
    type: string
  }
  summary: {
    initial_balance: number
    total_in: number
    total_out: number
    current_balance: number
  }
  transactions: LedgerTransactionItem[]
}

export interface TransactionPayload {
  type: TxType
  amount?: number
  rawExpression?: string
  raw_expression?: string
  accountId?: string
  account_id?: string
  toAccountId?: string | null
  destination_account_id?: string | null
  fee?: number
  admin_fee?: number
  categoryId?: string | null
  category_id?: string | null
  description?: string
  note?: string
  date?: string
  saveAsPreset?: boolean
  save_as_preset?: boolean
}

/**
 * 1. fetchRecentTransactions():
 * Memanggil GET /transaction untuk mengambil data transaksi terkini dari backend.
 */
export async function fetchRecentTransactions(
  accounts: Account[] = [],
  categories: Category[] = [],
): Promise<Transaction[]> {
  const response = await api.get<BackendTransactionItem[]>('/transaction')
  const list = Array.isArray(response.data) ? response.data : []

  return list.map((item) => {
    let resolvedAccountId = item.account_id || ''
    if (!resolvedAccountId && item.accountName) {
      const acc = accounts.find((a) => a.name.toLowerCase() === item.accountName?.toLowerCase())
      if (acc) resolvedAccountId = acc.id
    }

    let resolvedCategoryId = item.category_id || undefined
    if (!resolvedCategoryId && item.categoryName) {
      const cat = categories.find((c) => c.name.toLowerCase() === item.categoryName?.toLowerCase())
      if (cat) resolvedCategoryId = cat.id
    }

    return {
      id: item.id,
      date: item.date,
      type: backendTxTypeToFrontend(item.type),
      amount: item.amount,
      rawExpression: item.raw_expression || String(item.amount),
      accountId: resolvedAccountId,
      toAccountId: item.destination_account_id || null,
      fee: item.admin_fee || 0,
      categoryId: resolvedCategoryId,
      description: item.desc || '',
    }
  })
}

/**
 * 2. fetchLedgerByAccount(accountId):
 * Memanggil GET /transaction/account/:id untuk mengambil buku kas mutasi akun.
 */
export async function fetchLedgerByAccount(accountId: string): Promise<LedgerResponse> {
  const response = await api.get<LedgerResponse>(`/transaction/account/${accountId}`)
  return response.data
}

/**
 * Helper untuk normalisasi payload transaksi ke format body backend
 */
function buildTransactionBody(
  payload: TransactionPayload | Omit<Transaction, 'id'>,
  saveAsPreset = false,
) {
  const txType = payload.type
  const isTransfer = txType === 'transfer'

  const rawExpression =
    ('rawExpression' in payload && payload.rawExpression) ||
    ('raw_expression' in payload && payload.raw_expression) ||
    (payload.amount !== undefined ? String(payload.amount) : '0')

  const accountId =
    ('accountId' in payload && payload.accountId) ||
    ('account_id' in payload && payload.account_id) ||
    ''

  const destinationAccountId = isTransfer
    ? (('toAccountId' in payload && payload.toAccountId) ||
      ('destination_account_id' in payload && payload.destination_account_id) ||
      null)
    : null

  const adminFee = isTransfer
    ? (('fee' in payload && payload.fee) || ('admin_fee' in payload && payload.admin_fee) || 0)
    : 0

  const categoryId = isTransfer
    ? null
    : (('categoryId' in payload && payload.categoryId) ||
      ('category_id' in payload && payload.category_id) ||
      null)

  const note =
    ('description' in payload && payload.description) ||
    ('note' in payload && payload.note) ||
    ''

  const date = payload.date || new Date().toISOString().slice(0, 10)

  const willSavePreset =
    saveAsPreset ||
    ('saveAsPreset' in payload && payload.saveAsPreset) ||
    ('save_as_preset' in payload && payload.save_as_preset) ||
    false

  return {
    type: frontendTxTypeToBackend(txType),
    raw_expression: String(rawExpression),
    account_id: accountId,
    destination_account_id: destinationAccountId,
    admin_fee: adminFee,
    category_id: categoryId,
    note: note.trim(),
    date,
    save_as_preset: Boolean(willSavePreset),
  }
}

/**
 * 3. createTransactionApi(payload):
 * Memanggil POST /transaction
 */
export async function createTransactionApi(
  payload: TransactionPayload | (Omit<Transaction, 'id'> & { saveAsPreset?: boolean; rawExpression?: string }),
  saveAsPreset = false,
): Promise<ApiResponse<{ id: string }>> {
  const body = buildTransactionBody(payload, saveAsPreset)
  return await api.post<{ id: string }>('/transaction', body)
}

/**
 * 4. runPresetTransactionApi(presetId):
 * Memanggil POST /transaction/preset/:id
 */
export async function runPresetTransactionApi(
  presetId: string,
): Promise<ApiResponse<{ id: string }>> {
  return await api.post<{ id: string }>(`/transaction/preset/${presetId}`)
}

/**
 * 5. updateTransactionApi(id, payload):
 * Memanggil PUT /transaction/:id
 */
export async function updateTransactionApi(
  id: string,
  payload: TransactionPayload | (Transaction & { rawExpression?: string }),
): Promise<ApiResponse<{ id: string }>> {
  const body = buildTransactionBody(payload)
  return await api.put<{ id: string }>(`/transaction/${id}`, body)
}

/**
 * 6. deleteTransactionApi(id):
 * Memanggil DELETE /transaction/:id
 */
export async function deleteTransactionApi(id: string): Promise<ApiResponse<unknown>> {
  return await api.delete<unknown>(`/transaction/${id}`)
}
