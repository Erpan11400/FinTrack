import type { Account, Transaction } from '../types'

/**
 * Menghitung saldo berjalan per akun berdasarkan saldo awal dan riwayat transaksi.
 */
export function calculateAccountBalances(accounts: Account[], transactions: Transaction[]) {
  const balances: Record<string, number> = {}
  accounts.forEach((a) => (balances[a.id] = a.initialBalance || 0))

  const sorted = [...transactions].sort((a, b) => a.date.localeCompare(b.date))
  sorted.forEach((t) => {
    if (t.type === 'pemasukan') {
      balances[t.accountId] = (balances[t.accountId] || 0) + t.amount
    } else if (t.type === 'pengeluaran') {
      balances[t.accountId] = (balances[t.accountId] || 0) - t.amount
    } else {
      balances[t.accountId] = (balances[t.accountId] || 0) - (t.amount + (t.fee || 0))
      if (t.toAccountId) balances[t.toAccountId] = (balances[t.toAccountId] || 0) + t.amount
    }
  })
  return balances
}
