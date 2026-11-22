import { api } from '../lib/api'
import type { CashflowPeriod } from '../types'

export interface DashboardTotals {
  inflow: number
  outflow: number
  net: number
  is_deficit: boolean
  total_assets: number
}

export interface AssetCompositionItem {
  id: string
  name: string
  type: string
  color: string
  balance: number
}

export interface DashboardSummaryResponse {
  totals: DashboardTotals
  asset_composition: AssetCompositionItem[]
}

export interface CashflowSeriesItem {
  label: string
  inflow: number
  outflow: number
}

export interface CashflowResponse {
  period: CashflowPeriod
  series: CashflowSeriesItem[]
}

export interface PeakSpendingDay {
  date: string
  label: string
  amount: number
}

export interface DominantCategory {
  id: string
  name: string
  amount: number
}

export interface SavingsRate {
  percentage: number
  is_positive: boolean
}

export interface AnalyticsInsights {
  peak_spending_day: PeakSpendingDay | null
  dominant_category: DominantCategory | null
  savings_rate: SavingsRate
}

export interface TopCategoryItem {
  id: string
  name: string
  color: string
  amount: number
}

export interface CategoryBreakdownItem {
  id: string
  name: string
  color: string
  amount: number
  percentage: number
}

export interface AnalyticsSummaryResponse {
  insights: AnalyticsInsights
  top_categories: TopCategoryItem[]
  category_breakdown: CategoryBreakdownItem[]
}

function extractData<T>(res: unknown): T {
  if (res && typeof res === 'object') {
    // Jika format ApiResponse { data: ... }
    if ('data' in res) {
      const inner = (res as { data: unknown }).data
      // Jika ternyata terbungkus dua kali
      if (inner && typeof inner === 'object' && 'data' in inner && !('totals' in inner) && !('series' in inner) && !('insights' in inner)) {
        return (inner as { data: T }).data
      }
      return inner as T
    }
  }
  return res as T
}

/**
 * Mengambil ringkasan dashboard: total pemasukan, pengeluaran, net, status defisit,
 * total aset, dan komposisi saldo akun.
 */
export async function fetchDashboardSummary(): Promise<DashboardSummaryResponse> {
  const res = await api.get<DashboardSummaryResponse>('/summary')
  return extractData<DashboardSummaryResponse>(res)
}

/**
 * Mengambil ringkasan grafik arus kas (inflow vs outflow) berdasarkan periode:
 * 'harian', 'mingguan', 'bulanan', atau 'tahunan'.
 */
export async function fetchCashflowSummary(period: CashflowPeriod): Promise<CashflowResponse> {
  const res = await api.get<CashflowResponse>(`/summary/cashflow?period=${period}`)
  return extractData<CashflowResponse>(res)
}

/**
 * Mengambil data analisis pola konsumsi keuangan: insights (hari belanja tertinggi,
 * kategori dominan, rasio tabungan), top 5 kategori, dan breakdown per kategori.
 */
export async function fetchAnalyticsSummary(): Promise<AnalyticsSummaryResponse> {
  const res = await api.get<AnalyticsSummaryResponse>('/summary/analytics')
  return extractData<AnalyticsSummaryResponse>(res)
}
