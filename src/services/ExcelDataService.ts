import type { ParseProgress } from '@/types/sales'
import { normalizeSalesRows } from '@/utils/dataParser'
import type { SalesRecord } from '@/types/sales'
import * as XLSX from 'xlsx'

export class ExcelDataService {
  async parseFile(
    file: File,
    onProgress?: (progress: ParseProgress) => void,
  ): Promise<{ records: SalesRecord[]; fileName: string }> {
    onProgress?.({
      stage: 'reading',
      percent: 5,
      message: `Reading ${file.name}…`,
    })

    const buffer = await file.arrayBuffer()

    onProgress?.({
      stage: 'parsing',
      percent: 25,
      message: 'Parsing workbook sheets…',
    })

    const workbook = XLSX.read(buffer, {
      type: 'array',
      cellDates: true,
      raw: false,
      dense: false,
    })

    const sheetName = this.detectSheet(workbook)
    const sheet = workbook.Sheets[sheetName]
    if (!sheet) {
      throw new Error(`Sheet "${sheetName}" not found in workbook.`)
    }

    onProgress?.({
      stage: 'parsing',
      percent: 45,
      message: `Extracting rows from "${sheetName}"…`,
    })

    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: null,
      raw: false,
      blankrows: false,
    })

    onProgress?.({
      stage: 'normalizing',
      percent: 55,
      message: `Normalizing ${rawRows.length.toLocaleString('en-IN')} rows…`,
      rowCount: rawRows.length,
    })

    const records = normalizeSalesRows(rawRows, (percent, processed) => {
      onProgress?.({
        stage: 'normalizing',
        percent: 55 + Math.round(percent * 0.4),
        message: `Normalized ${processed.toLocaleString('en-IN')} rows…`,
        rowCount: processed,
      })
    })

    onProgress?.({
      stage: 'done',
      percent: 100,
      message: `Loaded ${records.length.toLocaleString('en-IN')} records`,
      rowCount: records.length,
    })

    return { records, fileName: file.name }
  }

  async parseUrl(
    url: string,
    onProgress?: (progress: ParseProgress) => void,
  ): Promise<{ records: SalesRecord[]; fileName: string }> {
    onProgress?.({
      stage: 'reading',
      percent: 5,
      message: 'Fetching Excel file…',
    })

    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`Failed to fetch Excel file: ${response.status} ${response.statusText}`)
    }

    const blob = await response.blob()
    const fileName = url.split('/').pop() ?? 'sales-register.xlsx'
    const file = new File([blob], fileName, {
      type: blob.type || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })

    return this.parseFile(file, onProgress)
  }

  private detectSheet(workbook: XLSX.WorkBook): string {
    if (!workbook.SheetNames.length) {
      throw new Error('Workbook contains no sheets.')
    }

    // Prefer sheet with the most populated cells / first non-empty
    let best = workbook.SheetNames[0]!
    let bestScore = -1

    for (const name of workbook.SheetNames) {
      const sheet = workbook.Sheets[name]
      if (!sheet || !sheet['!ref']) continue
      const range = XLSX.utils.decode_range(sheet['!ref'])
      const score = (range.e.r - range.s.r + 1) * (range.e.c - range.s.c + 1)
      if (score > bestScore) {
        bestScore = score
        best = name
      }
    }

    return best
  }
}

export const excelDataService = new ExcelDataService()
