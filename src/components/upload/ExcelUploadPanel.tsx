import { useCallback, useState } from 'react'
import { motion } from 'framer-motion'
import { FileSpreadsheet, Loader2, UploadCloud } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { useSalesData } from '@/context/SalesDataContext'

const SAMPLE_URL = '/data/EXPORT.XLSX'

export function ExcelUploadPanel() {
  const { loadFromFile, loadFromUrl, loadFromOData, loadFromApi, isLoading, progress, error, meta } =
    useSalesData()
  const [dragOver, setDragOver] = useState(false)

  const onFiles = useCallback(
    async (files: FileList | null) => {
      const file = files?.[0]
      if (!file) return
      const ext = file.name.toLowerCase()
      if (!ext.endsWith('.xlsx') && !ext.endsWith('.xls')) {
        alert('Please upload a .xlsx or .xls Excel file.')
        return
      }
      await loadFromFile(file)
    },
    [loadFromFile],
  )

  return (
    <div className="mx-auto grid max-w-4xl gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Data Source</CardTitle>
          <CardDescription>
            Load from Excel, SAP OData, or the MSSQL REST API (Sales_Register). Dashboard UI
            stays the same — only the repository changes.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <motion.div
            onDragOver={(e) => {
              e.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragOver(false)
              void onFiles(e.dataTransfer.files)
            }}
            className={`rounded-2xl border border-dashed p-10 text-center transition-all ${
              dragOver
                ? 'border-[#0A6ED1] bg-[#0A6ED1]/5'
                : 'border-slate-300 bg-slate-50'
            }`}
          >
            <UploadCloud className="mx-auto mb-3 h-10 w-10 text-[#0A6ED1]" />
            <div className="text-sm font-medium text-[#0b1f3a]">
              Drop Sales Register Excel here
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Supports .xlsx / .xls · optimized for 100,000+ rows
            </div>
            <label className="mt-5 inline-flex cursor-pointer">
              <input
                type="file"
                accept=".xlsx,.xls,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className="hidden"
                onChange={(e) => void onFiles(e.target.files)}
              />
              <span className="inline-flex h-10 items-center rounded-xl bg-[#0A6ED1] px-4 text-sm font-medium text-white shadow-lg shadow-red-500/15 hover:bg-[#0854A0]">
                Browse Files
              </span>
            </label>
          </motion.div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              disabled={isLoading}
              onClick={() => void loadFromUrl(SAMPLE_URL)}
            >
              <FileSpreadsheet className="h-4 w-4" />
              Load bundled EXPORT.XLSX
            </Button>
            <Button variant="outline" disabled={isLoading} onClick={() => void loadFromOData()}>
              Connect SAP OData
            </Button>
            <Button variant="outline" disabled={isLoading} onClick={() => void loadFromApi()}>
              Load from SQL API
            </Button>
          </div>

          {isLoading || progress ? (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-sm text-slate-600">
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin text-[#0A6ED1]" /> : null}
                {progress?.message ?? 'Working…'}
              </div>
              <Progress value={progress?.percent ?? 0} />
            </div>
          ) : null}

          {error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          {meta && !isLoading ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              Loaded {meta.records.length.toLocaleString('en-IN')} records from{' '}
              <strong>{meta.fileName ?? meta.source.toUpperCase()}</strong> at{' '}
              {new Date(meta.loadedAt).toLocaleString('en-IN')}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
