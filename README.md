# Enterprise Sales Register Analytics Dashboard

Executive analytics for Sales Register data. Phase 1 reads Excel via SheetJS; Phase 2 swaps to SAP OData through the same repository interface — **no dashboard UI changes**.

## Architecture

```
ExcelDataService / SAPODataService
        ↓
   ISalesRepository (ExcelRepository | SAPRepository)
        ↓
   SalesDataContext + analytics engine
        ↓
   Dashboard / Charts / Tables / KPIs
```

## Quick start

```bash
npm install
npm run dev
```

1. Open **Data Source**
2. Click **Load bundled EXPORT.XLSX** (or upload your own `.xlsx` / `.xls`)
3. Explore Executive Dashboard, Advanced Analytics, and Data Grid

## Switch to SAP OData

1. Set env vars from `.env.example`
2. Change `DATA_SOURCE` in `src/constants/index.ts` to `'odata'`, **or** use the “Connect SAP OData” button (creates `SAPRepository` at runtime)

## Scripts

- `npm run dev` — Vite dev server
- `npm run build` — production build
- `npm run preview` — preview build
- `npm run lint` — oxlint
