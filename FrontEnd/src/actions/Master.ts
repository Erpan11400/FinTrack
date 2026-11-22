import api, { type ApiResponse } from '../lib/api'
import type { Account, AccountType, Category, CategoryType, Preset, TxType } from '../types'

export interface BackendAccount {
  id: string
  name: string
  type: string
  initial_balance?: number
  icon?: string
  color?: string | null
  is_active?: boolean
}

export type BackendAccountType = 'bank' | 'e-wallet' | 'cash' | 'investment' | 'other'

/**
 * Normalisasi tipe akun dari backend ke tipe enum frontend secara aman.
 */
export function backendTypeToFrontend(type: string): AccountType {
  const normalized = (type || '').trim().toLowerCase()
  switch (normalized) {
    case 'bank':
      return 'Bank'
    case 'e-wallet':
    case 'ewallet':
      return 'E-Wallet'
    case 'cash':
    case 'tunai':
      return 'Tunai'
    case 'investment':
    case 'investasi':
      return 'Investasi'
    default:
      return 'Bank'
  }
}

/**
 * Normalisasi tipe akun dari frontend ke tipe enum backend secara aman.
 */
export function frontendTypeToBackend(type: AccountType): BackendAccountType {
  switch (type) {
    case 'Bank':
      return 'bank'
    case 'E-Wallet':
      return 'e-wallet'
    case 'Tunai':
      return 'cash'
    case 'Investasi':
      return 'investment'
    default:
      return 'bank'
  }
}

/**
 * Konversi objek akun dari backend ke format interface Account frontend.
 */
export function mapBackendToAccount(raw: BackendAccount): Account {
  return {
    id: raw.id,
    name: raw.name,
    type: backendTypeToFrontend(raw.type),
    initialBalance: typeof raw.initial_balance === 'number' ? raw.initial_balance : 0,
    icon: raw.icon || 'landmark',
    color: raw.color || '#2563eb',
    active: raw.is_active !== false,
  }
}

export interface AccountPayload {
  name: string
  type: AccountType
  initialBalance: number
  icon?: string
  color?: string
  active?: boolean
}

/**
 * 1. fetchAccounts():
 * Memanggil GET /account dan mengonversi response ke tipe Account frontend.
 */
export async function fetchAccounts(): Promise<Account[]> {
  const response = await api.get<BackendAccount[]>('/account')
  const list = Array.isArray(response.data) ? response.data : []
  return list.map(mapBackendToAccount)
}

/**
 * 2. createAccountApi(payload):
 * Memanggil POST /account dengan body { name, type, initial_balance, color, icon, is_active }.
 */
export async function createAccountApi(
  payload: AccountPayload | Omit<Account, 'id'>,
): Promise<ApiResponse<BackendAccount>> {
  const body = {
    name: payload.name.trim(),
    type: frontendTypeToBackend(payload.type),
    initial_balance: payload.initialBalance,
    color: payload.color || null,
    icon: payload.icon || 'landmark',
    is_active: payload.active !== false,
  }

  return await api.post<BackendAccount>('/account', body)
}

/**
 * 3. updateAccountApi(id, payload):
 * Memanggil PUT /account/:id dengan body { name, type, initial_balance, color, icon, is_active }.
 */
export async function updateAccountApi(
  id: string,
  payload: Partial<AccountPayload | Account>,
): Promise<ApiResponse<BackendAccount>> {
  const body: Record<string, unknown> = {}

  if (payload.name !== undefined) {
    body.name = payload.name.trim()
  }
  if (payload.type !== undefined) {
    body.type = frontendTypeToBackend(payload.type)
  }
  if (payload.initialBalance !== undefined) {
    body.initial_balance = payload.initialBalance
  }
  if (payload.color !== undefined) {
    body.color = payload.color || null
  }
  if (payload.icon !== undefined) {
    body.icon = payload.icon || 'landmark'
  }
  if (payload.active !== undefined) {
    body.is_active = payload.active
  }

  return await api.put<BackendAccount>(`/account/${id}`, body)
}

/**
 * 4. toggleAccountStatusApi(id, isActive):
 * Memanggil PATCH /account/:id dengan body { is_active: isActive }.
 */
export async function toggleAccountStatusApi(
  id: string,
  isActive: boolean,
): Promise<ApiResponse<{ id: string; name: string; is_active: boolean }>> {
  return await api.patch<{ id: string; name: string; is_active: boolean }>(`/account/${id}`, {
    is_active: isActive,
  })
}

// ==========================================
// MASTER CATEGORY INTEGRATION
// ==========================================

export interface BackendCategory {
  id: string
  name: string
  type?: string
  color?: string | null
  is_active?: boolean
}

export type BackendCategoryType = 'income' | 'expense'

/**
 * Normalisasi tipe kategori dari backend ke tipe enum frontend.
 */
export function backendCategoryTypeToFrontend(type: string): CategoryType {
  const normalized = (type || '').trim().toLowerCase()
  switch (normalized) {
    case 'income':
    case 'pemasukan':
      return 'pemasukan'
    case 'expense':
    case 'pengeluaran':
    default:
      return 'pengeluaran'
  }
}

/**
 * Normalisasi tipe kategori dari frontend ke tipe enum backend.
 */
export function frontendCategoryTypeToBackend(type: CategoryType): BackendCategoryType {
  switch (type) {
    case 'pemasukan':
      return 'income'
    case 'pengeluaran':
    default:
      return 'expense'
  }
}

/**
 * Konversi objek kategori dari backend ke format interface Category frontend.
 */
export function mapBackendToCategory(raw: BackendCategory): Category {
  return {
    id: raw.id,
    name: raw.name,
    type: backendCategoryTypeToFrontend(raw.type || 'expense'),
    color: raw.color || '#6366f1',
    active: raw.is_active !== false,
  }
}

export interface CategoryPayload {
  name: string
  type: CategoryType
  color?: string
  active?: boolean
}

/**
 * 1. fetchCategories():
 * Memanggil GET /category dan mengonversi response ke tipe Category frontend.
 */
export async function fetchCategories(): Promise<Category[]> {
  const response = await api.get<BackendCategory[]>('/category')
  const list = Array.isArray(response.data) ? response.data : []
  return list.map(mapBackendToCategory)
}

/**
 * 2. createCategoryApi(payload):
 * Memanggil POST /category dengan body { name, type, color, is_active }
 */
export async function createCategoryApi(
  payload: CategoryPayload | Omit<Category, 'id'>,
): Promise<ApiResponse<BackendCategory>> {
  const body = {
    name: payload.name.trim(),
    type: frontendCategoryTypeToBackend(payload.type),
    color: payload.color || null,
    is_active: payload.active !== false,
  }

  return await api.post<BackendCategory>('/category', body)
}

/**
 * 3. updateCategoryApi(id, payload):
 * Memanggil PUT /category/:id dengan body { name, type, color, is_active }
 */
export async function updateCategoryApi(
  id: string,
  payload: Partial<CategoryPayload | Category>,
): Promise<ApiResponse<unknown>> {
  const body: Record<string, unknown> = {}

  if (payload.name !== undefined) {
    body.name = payload.name.trim()
  }
  if (payload.type !== undefined) {
    body.type = frontendCategoryTypeToBackend(payload.type)
  }
  if (payload.color !== undefined) {
    body.color = payload.color || null
  }
  if (payload.active !== undefined) {
    body.is_active = payload.active
  }

  return await api.put<unknown>(`/category/${id}`, body)
}

/**
 * 4. toggleCategoryStatusApi(id, isActive):
 * Memanggil PATCH /category/:id dengan body { is_active: isActive }
 */
export async function toggleCategoryStatusApi(
  id: string,
  isActive: boolean,
): Promise<ApiResponse<unknown>> {
  return await api.patch<unknown>(`/category/${id}`, {
    is_active: isActive,
  })
}

// ==========================================
// MASTER PRESET INTEGRATION
// ==========================================

export type BackendTxType = 'income' | 'expense' | 'transfer'

export function backendTxTypeToFrontend(type: string): TxType {
  const normalized = (type || '').trim().toLowerCase()
  switch (normalized) {
    case 'income':
    case 'pemasukan':
      return 'pemasukan'
    case 'transfer':
      return 'transfer'
    case 'expense':
    case 'pengeluaran':
    default:
      return 'pengeluaran'
  }
}

export function frontendTxTypeToBackend(type: TxType): BackendTxType {
  switch (type) {
    case 'pemasukan':
      return 'income'
    case 'transfer':
      return 'transfer'
    case 'pengeluaran':
    default:
      return 'expense'
  }
}

export interface BackendPreset {
  id: string
  name: string
  type: string
  amount: number
  raw_expression?: string
  account_id?: string | null
  account_name?: string | null
  destination_account_id?: string | null
  destination_account_name?: string | null
  admin_fee?: number
  category_id?: string | null
  category_name?: string | null
  note?: string
  icon?: string
}

export function mapBackendToPreset(
  raw: BackendPreset,
  accounts: Account[],
  categories: Category[],
): Preset {
  // Resolusi accountId
  let resolvedAccountId = raw.account_id || ''
  if (!resolvedAccountId && raw.account_name) {
    const foundAcc = accounts.find((a) => a.name.toLowerCase() === raw.account_name?.toLowerCase())
    if (foundAcc) resolvedAccountId = foundAcc.id
  }
  if (!resolvedAccountId && accounts.length > 0) {
    resolvedAccountId = accounts[0].id
  }

  // Resolusi destination_account_id (toAccountId)
  let resolvedToAccountId = raw.destination_account_id || undefined
  if (!resolvedToAccountId && raw.destination_account_name) {
    const foundToAcc = accounts.find(
      (a) => a.name.toLowerCase() === raw.destination_account_name?.toLowerCase(),
    )
    if (foundToAcc) resolvedToAccountId = foundToAcc.id
  }

  // Resolusi categoryId
  let resolvedCategoryId = raw.category_id || undefined
  if (!resolvedCategoryId && raw.category_name) {
    const foundCat = categories.find(
      (c) => c.name.toLowerCase() === raw.category_name?.toLowerCase(),
    )
    if (foundCat) resolvedCategoryId = foundCat.id
  }

  const txType = backendTxTypeToFrontend(raw.type)

  return {
    id: raw.id,
    name: raw.name,
    label: raw.name,
    type: txType,
    amount: typeof raw.amount === 'number' ? raw.amount : 0,
    rawExpression: raw.raw_expression || (raw.amount ? String(raw.amount) : ''),
    accountId: resolvedAccountId,
    toAccountId: txType === 'transfer' ? resolvedToAccountId : undefined,
    categoryId: txType === 'transfer' ? undefined : resolvedCategoryId,
    fee: txType === 'transfer' ? (raw.admin_fee || 0) : undefined,
    description: raw.note || raw.name,
    icon: raw.icon || 'zap',
  }
}

/**
 * 1. fetchPresets(accounts, categories):
 * Memanggil GET /preset dan mengonversi ke tipe Preset frontend.
 */
export async function fetchPresets(
  accounts: Account[] = [],
  categories: Category[] = [],
): Promise<Preset[]> {
  const response = await api.get<BackendPreset[]>('/preset')
  const list = Array.isArray(response.data) ? response.data : []
  return list.map((item) => mapBackendToPreset(item, accounts, categories))
}

/**
 * 2. createPresetApi(payload):
 * Memanggil POST /preset dengan body { name, type, raw_expression, account_id, destination_account_id, admin_fee, category_id, note, icon }
 */
export async function createPresetApi(
  payload: Omit<Preset, 'id'>,
): Promise<ApiResponse<unknown>> {
  const isTransfer = payload.type === 'transfer'
  const body = {
    name: payload.name.trim(),
    type: frontendTxTypeToBackend(payload.type),
    raw_expression: payload.rawExpression?.trim() || String(payload.amount),
    account_id: payload.accountId,
    destination_account_id: isTransfer ? (payload.toAccountId || null) : null,
    admin_fee: isTransfer ? (payload.fee || 0) : 0,
    category_id: isTransfer ? null : (payload.categoryId || null),
    note: payload.description?.trim() || payload.name.trim(),
    icon: payload.icon || 'zap',
  }

  return await api.post<unknown>('/preset', body)
}

/**
 * 3. updatePresetApi(id, payload):
 * Memanggil PUT /preset/:id
 */
export async function updatePresetApi(
  id: string,
  payload: Preset,
): Promise<ApiResponse<unknown>> {
  const isTransfer = payload.type === 'transfer'
  const body = {
    name: payload.name.trim(),
    type: frontendTxTypeToBackend(payload.type),
    raw_expression: payload.rawExpression?.trim() || String(payload.amount),
    account_id: payload.accountId,
    destination_account_id: isTransfer ? (payload.toAccountId || null) : null,
    admin_fee: isTransfer ? (payload.fee || 0) : 0,
    category_id: isTransfer ? null : (payload.categoryId || null),
    note: payload.description?.trim() || payload.name.trim(),
    icon: payload.icon || 'zap',
  }

  return await api.put<unknown>(`/preset/${id}`, body)
}

/**
 * 4. deletePresetApi(id):
 * Memanggil DELETE /preset/:id
 */
export async function deletePresetApi(id: string): Promise<ApiResponse<unknown>> {
  return await api.delete<unknown>(`/preset/${id}`)
}
