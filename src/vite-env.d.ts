/// <reference types="vite/client" />

declare module '*.png' {
  const src: string
  export default src
}

interface ImportMetaEnv {
  readonly VITE_ODATA_BASE_URL?: string
  readonly VITE_ODATA_ENTITY_SET?: string
  readonly VITE_DATA_SOURCE?: 'excel' | 'odata' | 'api'
  readonly VITE_API_BASE_URL?: string
  readonly VITE_SAP_CLIENT?: string
  readonly VITE_SAP_USER?: string
  readonly VITE_SAP_PASSWORD?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
