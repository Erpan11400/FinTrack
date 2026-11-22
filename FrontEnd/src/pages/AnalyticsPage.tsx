import { useEffect, useState } from 'react'
import { Bar } from 'react-chartjs-2'
import { Calendar, Crown, Flame, PiggyBank } from 'lucide-react'
import '../lib/chart'
import { useFinance } from '../hooks/useFinance'
import { fetchAnalyticsSummary, type AnalyticsSummaryResponse } from '../actions/Summary'
import { formatRp } from '../lib/utils'

export default function AnalyticsPage() {
  const { transactions } = useFinance()
  const [data, setData] = useState<AnalyticsSummaryResponse | null>(null)

  const currentMonthLabel = new Date().toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  })

  useEffect(() => {
    let ignore = false
    fetchAnalyticsSummary()
      .then((res) => {
        if (!ignore && res) {
          setData(res)
        }
      })
      .catch((err) => {
        console.error('Failed to fetch analytics summary:', err)
      })

    return () => {
      ignore = true
    }
  }, [transactions])

  const peak = data?.insights.peak_spending_day
  const peakLabel = peak ? `${peak.label} · ${formatRp(peak.amount)}` : '-'

  const dominant = data?.insights.dominant_category
  const dominantName = dominant?.name ?? '-'

  const savingsRate = data?.insights.savings_rate.percentage ?? 0
  const isPositiveSavings = data?.insights.savings_rate.is_positive ?? true

  const top5 = data?.top_categories ?? []
  const breakdown = data?.category_breakdown ?? []

  const insights = [
    {
      icon: Flame,
      tone: 'amber',
      title: 'Hari Pengeluaran Tertinggi',
      value: peakLabel,
      desc: 'Hari dengan lonjakan konsumsi terbesar',
      valueClass: 'text-white',
    },
    {
      icon: Crown,
      tone: 'rose',
      title: 'Kategori Dominan',
      value: dominantName,
      desc: 'Menyerap porsi anggaran terbanyak',
      valueClass: 'text-rose-300',
    },
    {
      icon: PiggyBank,
      tone: 'emerald',
      title: 'Rasio Tabungan / Surplus',
      value: `${savingsRate.toFixed(1)}%`,
      desc: 'Persentase net cash flow dari pemasukan',
      valueClass: isPositiveSavings ? 'text-emerald-400' : 'text-rose-400',
    },
  ] as const

  const tones = {
    amber: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
    rose: 'bg-rose-500/10 border-rose-500/20 text-rose-400',
    emerald: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
  }

  return (
    <div className="space-y-6">
      <div className="glass-panel flex flex-col justify-between gap-3 rounded-2xl p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-white">Analisis Tren & Pola Konsumsi</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Identifikasi kategori pengeluaran terbesar dan kebiasaan finansial
          </p>
        </div>
        <div className="inline-flex items-center gap-2 self-start rounded-xl border border-brand-500/30 bg-brand-500/10 px-3 py-1.5 text-xs font-medium text-brand-300 sm:self-auto">
          <Calendar className="size-3.5 text-brand-400" />
          <span>Periode Data: <strong className="font-semibold text-white">{currentMonthLabel}</strong></span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {insights.map(({ icon: Icon, tone, title, value, desc, valueClass }) => (
          <div key={title} className="glass-panel flex items-start gap-4 rounded-2xl p-5">
            <div className={`flex size-12 shrink-0 items-center justify-center rounded-2xl border ${tones[tone]}`}>
              <Icon className="size-5" />
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</span>
              <div className={`mt-1 text-xl font-bold ${valueClass}`}>{value}</div>
              <p className="mt-0.5 text-xs text-slate-500">{desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="glass-panel space-y-4 rounded-2xl p-5">
          <h3 className="text-base font-bold text-slate-100">Top 5 Kategori Pengeluaran</h3>
          <div className="relative h-64 w-full">
            <Bar
              data={{
                labels: top5.map((c) => c.name),
                datasets: [
                  {
                    label: 'Pengeluaran (Rp)',
                    data: top5.map((c) => c.amount),
                    backgroundColor: top5.map((c) => c.color || '#6366f1'),
                    borderRadius: 6,
                  },
                ],
              }}
              options={{
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  x: { ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,0.05)' } },
                  y: { ticks: { color: '#94a3b8' }, grid: { display: false } },
                },
              }}
            />
          </div>
        </div>

        <div className="glass-panel space-y-4 rounded-2xl p-5">
          <h3 className="text-base font-bold text-slate-100">Rincian Pola Konsumsi Kategori</h3>
          <div className="space-y-3">
            {breakdown.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900 p-3 text-xs">
                <div className="flex items-center gap-3">
                  <span className="size-3 rounded-full" style={{ backgroundColor: c.color }} />
                  <span className="font-semibold text-slate-200">{c.name}</span>
                </div>
                <div className="text-right">
                  <span className="font-mono font-bold text-white">{formatRp(c.amount)}</span>
                  <span className="block text-xs text-slate-500">{c.percentage}% dari total pengeluaran</span>
                </div>
              </div>
            ))}
            {breakdown.length === 0 && <p className="text-xs text-slate-500">Belum ada data pengeluaran.</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
