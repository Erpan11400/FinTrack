import { useRef, useState, type ChangeEvent } from 'react'
import { CircleCheck, CircleX, CloudUpload, FileSpreadsheet, RotateCcw, Upload } from 'lucide-react'
import { Button } from '../ui/Button'
import { useFinance } from '../../hooks/useFinance'
import { useToast } from '../../hooks/useToast'
import type { ImportCsvResult } from '../../actions/ExportImport'

const MAX_CSV_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

export function ImportPanel() {
  const { importTransactionsCsv } = useFinance()
  const { toast } = useToast()
  const fileRef = useRef<HTMLInputElement>(null)

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [isImporting, setIsImporting] = useState(false)
  const [importResult, setImportResult] = useState<ImportCsvResult | null>(null)

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null
    e.target.value = ''

    if (!file) return

    setImportResult(null)

    if (!file.name.toLowerCase().endsWith('.csv')) {
      const msg = 'Hanya file dengan ekstensi .csv yang diperbolehkan.'
      setFileError(msg)
      setSelectedFile(null)
      toast(msg, 'error')
      return
    }

    if (file.size > MAX_CSV_SIZE_BYTES) {
      const msg = 'Ukuran file terlalu besar. Maksimal ukuran file adalah 5 MB.'
      setFileError(msg)
      setSelectedFile(null)
      toast(msg, 'error')
      return
    }

    setFileError(null)
    setSelectedFile(file)
  }

  const handleImportSubmit = async () => {
    if (!selectedFile || isImporting) return
    setIsImporting(true)
    try {
      const result = await importTransactionsCsv(selectedFile)
      if (result) {
        setImportResult(result)
      }
    } finally {
      setIsImporting(false)
    }
  }

  const handleReset = () => {
    setSelectedFile(null)
    setFileError(null)
    setImportResult(null)
  }

  return (
    <div className="glass-panel w-full space-y-5 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-base font-bold text-white">Import Transaksi dari File CSV</h3>
          <p className="text-xs text-slate-400">
            Unggah berkas mutasi transaksi (.csv) untuk diimpor secara massal ke dalam sistem
          </p>
        </div>
        {(selectedFile || importResult || fileError) && (
          <Button variant="secondary" size="sm" onClick={handleReset} disabled={isImporting}>
            <RotateCcw className="size-3.5" /> Reset Pilihan
          </Button>
        )}
      </div>

      <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-xs">
        <div className="flex items-center gap-2 font-semibold text-slate-200">
          <FileSpreadsheet className="size-4 text-brand-400" />
          <span>Panduan Format Kolom CSV:</span>
        </div>
        <code className="block break-all rounded-lg border border-slate-800/80 bg-slate-950 p-2.5 font-mono text-[11px] text-brand-300">
          date, type, amount, account, destination_account, admin_fee, category, note, raw_expression
        </code>
        <p className="text-[11px] text-slate-400">
          Format file wajib <strong className="text-slate-300">.csv</strong> dengan ukuran maksimal{' '}
          <strong className="text-slate-300">5 MB</strong>. Kolom <code className="text-slate-300">date</code> berformat{' '}
          <code className="text-slate-300">YYYY-MM-DD</code>, dan <code className="text-slate-300">type</code> bernilai{' '}
          <code className="text-slate-300">income</code>, <code className="text-slate-300">expense</code>, atau{' '}
          <code className="text-slate-300">transfer</code>. Nama akun dan kategori dicocokkan secara otomatis (case-insensitive).
        </p>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={handleFileChange}
      />

      <Button
        variant="ghost"
        onClick={() => fileRef.current?.click()}
        disabled={isImporting}
        className="w-full flex-col rounded-2xl border-2 border-dashed border-slate-700 bg-slate-900/40 p-8 text-center hover:border-brand-500 active:scale-[0.99]"
      >
        <div className="mx-auto mb-1 flex size-12 items-center justify-center rounded-full bg-brand-500/10 text-brand-400">
          <CloudUpload className="size-6" />
        </div>
        <h4 className="text-sm font-semibold text-slate-200">
          {selectedFile ? selectedFile.name : 'Klik untuk memilih file CSV'}
        </h4>
        <p className="text-xs font-normal text-slate-500">
          {selectedFile
            ? `Ukuran file: ${(selectedFile.size / 1024).toFixed(1)} KB · Klik untuk mengganti file`
            : 'Hanya menerima file .csv (Maksimal 5 MB)'}
        </p>
      </Button>

      {fileError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-800/60 bg-rose-950/40 p-3.5 text-xs text-rose-300">
          <CircleX className="size-4 shrink-0 text-rose-400" />
          <span>{fileError}</span>
        </div>
      )}

      {selectedFile && !fileError && (
        <div className="flex flex-col items-stretch justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4 text-xs sm:flex-row sm:items-center">
          <div className="space-y-0.5">
            <div className="font-semibold text-white">File siap diimpor: {selectedFile.name}</div>
            <div className="text-[11px] text-slate-400">
              Klik tombol di samping untuk mengunggah dan memvalidasi data transaksi ke server.
            </div>
          </div>
          <Button
            variant="success"
            size="md"
            onClick={handleImportSubmit}
            disabled={isImporting}
            className="shrink-0"
          >
            <Upload className="size-4" />
            <span>{isImporting ? 'Memproses Import...' : 'Proses & Import CSV'}</span>
          </Button>
        </div>
      )}

      {importResult && (
        <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/80 p-4 text-xs">
          <div className="flex items-center gap-2 font-bold text-white">
            <CircleCheck className="size-4 text-emerald-400" />
            <span>Ringkasan Hasil Import CSV</span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-center">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Total Baris Dibaca
              </div>
              <div className="mt-1 text-xl font-bold text-slate-200">{importResult.totalRows}</div>
            </div>
            <div className="rounded-xl border border-emerald-900/50 bg-emerald-950/30 p-3 text-center">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                Berhasil Diimpor
              </div>
              <div className="mt-1 text-xl font-bold text-emerald-400">
                {importResult.importedCount}
              </div>
            </div>
            <div className="rounded-xl border border-rose-900/50 bg-rose-950/30 p-3 text-center">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-rose-400">
                Gagal Diimpor
              </div>
              <div className="mt-1 text-xl font-bold text-rose-400">{importResult.failedCount}</div>
            </div>
          </div>

          {importResult.errors.length > 0 && (
            <div className="space-y-2">
              <div className="font-semibold text-rose-300">
                Detail Baris yang Gagal ({importResult.errors.length} baris):
              </div>
              <ul className="max-h-52 space-y-1.5 overflow-y-auto rounded-xl border border-rose-900/40 bg-slate-950 p-3 text-[11px] text-rose-300">
                {importResult.errors.map((err, idx) => (
                  <li key={`${err.row}-${idx}`} className="flex items-start gap-2">
                    <span className="shrink-0 font-mono font-semibold text-rose-400">
                      Baris {err.row}:
                    </span>
                    <span>{err.message}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
