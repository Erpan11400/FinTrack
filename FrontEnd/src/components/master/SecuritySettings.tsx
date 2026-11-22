import { useState, type FormEvent } from 'react'
import {
  ShieldCheck,
  KeyRound,
  Timer,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react'
import { Button } from '../ui/Button'
import { Field, Input } from '../ui/Input'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'

const PRESET_TIMEOUTS = [
  { label: '1 Menit', value: 1 },
  { label: '5 Menit', value: 5 },
  { label: '15 Menit', value: 15 },
  { label: '30 Menit', value: 30 },
  { label: '60 Menit', value: 60 },
  { label: '7 Hari', value: 10080 },
]

function formatLockDuration(minutes: number): string {
  if (minutes === 10080) return '7 Hari'
  if (minutes >= 1440 && minutes % 1440 === 0) return `${minutes / 1440} Hari`
  return `${minutes} Menit`
}

export function SecuritySettings() {
  const {
    isDefaultPassword,
    changePassword,
    autoLockMinutes,
    updateAutoLockMinutes,
  } = useAuth()
  const { toast } = useToast()

  // Change Password state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [passLoading, setPassLoading] = useState(false)

  // Auto Lock state
  const [selectedMinutes, setSelectedMinutes] = useState<number>(autoLockMinutes)
  const [customMinutes, setCustomMinutes] = useState<string>(
    PRESET_TIMEOUTS.some((p) => p.value === autoLockMinutes) ? '' : String(autoLockMinutes),
  )
  const [lockLoading, setLockLoading] = useState(false)
  const [prevAutoLockMinutes, setPrevAutoLockMinutes] = useState<number>(autoLockMinutes)

  if (prevAutoLockMinutes !== autoLockMinutes) {
    setPrevAutoLockMinutes(autoLockMinutes)
    setSelectedMinutes(autoLockMinutes)
    setCustomMinutes(
      PRESET_TIMEOUTS.some((p) => p.value === autoLockMinutes) ? '' : String(autoLockMinutes),
    )
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault()

    if (!currentPassword) {
      toast('Masukkan master password saat ini.', 'warning')
      return
    }

    if (!newPassword || newPassword.length < 4) {
      toast('Password baru minimal 4 karakter.', 'warning')
      return
    }

    if (newPassword !== confirmPassword) {
      toast('Konfirmasi password tidak cocok dengan password baru.', 'error')
      return
    }

    setPassLoading(true)
    try {
      const res = await changePassword(currentPassword, newPassword)
      if (res.success) {
        toast(res.message || 'Master password berhasil diperbarui!', 'success')
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
      } else {
        toast(res.message || 'Gagal mengubah password.', 'error')
      }
    } catch {
      toast('Terjadi kesalahan saat memproses password.', 'error')
    } finally {
      setPassLoading(false)
    }
  }

  async function handleSaveAutoLock(e: FormEvent) {
    e.preventDefault()
    const targetMinutes = customMinutes !== '' ? parseInt(customMinutes, 10) : selectedMinutes
    if (isNaN(targetMinutes) || targetMinutes < 1) {
      toast('Masukkan angka menit yang valid (minimal 1 menit).', 'warning')
      return
    }

    setLockLoading(true)
    try {
      const res = await updateAutoLockMinutes(targetMinutes)
      if (res.success) {
        toast(res.message || `Durasi auto-lock berhasil diperbarui menjadi ${targetMinutes} menit.`, 'success')
      } else {
        toast(res.message || 'Gagal memperbarui durasi auto-lock.', 'error')
      }
    } catch {
      toast('Terjadi kesalahan saat menyimpan durasi auto-lock.', 'error')
    } finally {
      setLockLoading(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* PANEL 1: GANTI MASTER PASSWORD */}
      <div className="glass-panel space-y-5 rounded-2xl p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <KeyRound className="size-5 text-brand-400" />
              <h3 className="text-base font-bold text-white">Ganti Master Password</h3>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Perbarui kunci pengaman utama untuk mengakses aplikasi single-user ini.
            </p>
          </div>

          {isDefaultPassword ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300">
              <AlertTriangle className="size-3 text-amber-400" />
              Demo (admin123)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-400">
              <CheckCircle2 className="size-3" />
              Kustom Aktif
            </span>
          )}
        </div>

        {isDefaultPassword && (
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs text-amber-300">
            Aplikasi masih menggunakan password default demo: <code className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-amber-400">admin123</code>.
            Disarankan untuk menggantinya dengan password yang lebih kuat.
          </div>
        )}

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <Field label="Master Password Saat Ini" htmlFor="current-pass">
            <div className="relative">
              <Input
                id="current-pass"
                type={showCurrent ? 'text' : 'password'}
                required
                placeholder="••••••••••••"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="pr-10"
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowCurrent((p) => !p)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              >
                {showCurrent ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </Button>
            </div>
          </Field>

          <Field label="Master Password Baru" htmlFor="new-pass">
            <div className="relative">
              <Input
                id="new-pass"
                type={showNew ? 'text' : 'password'}
                required
                placeholder="Minimal 4 karakter"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="pr-10"
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowNew((p) => !p)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              >
                {showNew ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </Button>
            </div>
          </Field>

          <Field label="Konfirmasi Password Baru" htmlFor="confirm-pass">
            <div className="relative">
              <Input
                id="confirm-pass"
                type={showConfirm ? 'text' : 'password'}
                required
                placeholder="Ketik ulang password baru"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="pr-10"
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowConfirm((p) => !p)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              >
                {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </Button>
            </div>
          </Field>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button type="submit" disabled={passLoading}>
              <ShieldCheck className="size-4" /> Simpan Password Baru
            </Button>
          </div>
        </form>
      </div>

      {/* PANEL 2: WAKTU KUNCI OTOMATIS (AUTO-LOCK) */}
      <div className="glass-panel space-y-5 rounded-2xl p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Timer className="size-5 text-brand-400" />
              <h3 className="text-base font-bold text-white">Waktu Kunci Otomatis (Auto-Lock)</h3>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Masa berlaku sesi akses sebelum otomatis terkunci dan memerlukan login ulang.
            </p>
          </div>

          <span className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-center text-[11px] font-mono text-brand-300 whitespace-nowrap shrink-0">
            {formatLockDuration(autoLockMinutes)}
          </span>
        </div>

        <form onSubmit={handleSaveAutoLock} className="space-y-4">
          <Field label="Pilih Durasi Standar:">
            <div className="grid grid-cols-3 gap-2">
              {PRESET_TIMEOUTS.map((preset) => {
                const isSelected = customMinutes === '' && selectedMinutes === preset.value
                return (
                  <Button
                    key={preset.value}
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedMinutes(preset.value)
                      setCustomMinutes('')
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium ${isSelected
                      ? 'border-brand-500 bg-brand-600/20 text-brand-300 shadow-sm shadow-brand-500/20 hover:text-brand-200'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                  >
                    {preset.label}
                  </Button>
                )
              })}
            </div>
          </Field>

          <Field
            label="Atau Masukkan Waktu Kustom (dalam menit):"
            htmlFor="custom-lock-minutes"
          >
            <Input
              id="custom-lock-minutes"
              type="number"
              min="1"
              max="10080"
              placeholder="Contoh: 3, 10, 45 menit"
              value={customMinutes}
              onChange={(e) => {
                setCustomMinutes(e.target.value)
              }}
            />
          </Field>

          <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-3 text-xs text-slate-400 space-y-1">
            <p className="font-semibold text-slate-300">Catatan Keamanan:</p>
            <p>
              Sesi diamankan menggunakan token JWT pada HTTP-only cookie dengan masa berlaku tetap sesuai durasi Auto-Lock. Saat masa berlaku sesi habis, request berikutnya ke server akan otomatis mengunci akses dan mengarahkan Anda ke halaman login.
            </p>
          </div>

          <div className="pt-2">
            <Button type="submit" disabled={lockLoading}>
              <Timer className="size-4" /> Simpan Pengaturan Kunci Otomatis
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

