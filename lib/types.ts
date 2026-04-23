export type EventType = 'intake' | 'sale' | 'transfer' | 'adjustment'
export type SalesChannel = 'tiktok' | 'shopee' | 'website'

export interface Product {
  id: string
  name: string
  is_active: boolean
  created_at: string
}

export interface Variant {
  id: string
  product_id: string
  name: string
  sku: string | null
  is_active: boolean
  created_at: string
  product?: Product
}

export interface Holder {
  id: string
  name: string
  role_description: string
}

export interface Inventory {
  id: string
  holder_id: string
  variant_id: string
  quantity: number
  updated_at: string
  holder?: Holder
  variant?: Variant
}

export interface StockEvent {
  id: string
  event_type: EventType
  variant_id: string
  from_holder_id: string | null
  to_holder_id: string | null
  quantity: number
  channel: SalesChannel | null
  notes: string | null
  created_at: string
  variant?: Variant
  from_holder?: Holder
  to_holder?: Holder
}

export interface Settings {
  low_stock_threshold: number
  default_allocations: { a: number; b: number; c: number }
}

export interface VariantStockSummary {
  variant: Variant
  product: Product
  total: number
  byHolder: { holder: Holder; quantity: number }[]
  isLow: boolean
}
