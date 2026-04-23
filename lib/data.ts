import { createClient } from '@/lib/supabase/server'
import type { Holder, Inventory, Product, Settings, StockEvent, Variant, VariantStockSummary } from './types'

export async function getHolders(): Promise<Holder[]> {
  const supabase = await createClient()
  const { data } = await supabase.from('holders').select('*').order('name')
  return data ?? []
}

export async function getProducts(): Promise<Product[]> {
  const supabase = await createClient()
  const { data } = await supabase.from('products').select('*').eq('is_active', true).order('name')
  return data ?? []
}

export async function getVariants(): Promise<Variant[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('variants')
    .select('*, product:products(*)')
    .eq('is_active', true)
    .order('name')
  return data ?? []
}

export async function getAllVariants(): Promise<Variant[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('variants')
    .select('*, product:products(*)')
    .order('name')
  return data ?? []
}

export async function getInventory(): Promise<Inventory[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('inventory')
    .select('*, holder:holders(*), variant:variants(*, product:products(*))')
  return data ?? []
}

export async function getSettings(): Promise<Settings> {
  const supabase = await createClient()
  const { data } = await supabase.from('settings').select('*')
  const rows = data ?? []
  const threshold = rows.find(r => r.key === 'low_stock_threshold')?.value ?? 5
  const allocations = rows.find(r => r.key === 'default_allocations')?.value ?? { a: 0.1, b: 0.2, c: 0.7 }
  return { low_stock_threshold: Number(threshold), default_allocations: allocations }
}

export async function getStockEvents(limit = 100): Promise<StockEvent[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('stock_events')
    .select('*, variant:variants(*, product:products(*)), from_holder:holders!stock_events_from_holder_id_fkey(*), to_holder:holders!stock_events_to_holder_id_fkey(*)')
    .order('created_at', { ascending: false })
    .limit(limit)
  return data ?? []
}

export async function getDashboardData(): Promise<{
  summaries: VariantStockSummary[]
  holders: Holder[]
  settings: Settings
}> {
  const [inventory, holders, settings] = await Promise.all([
    getInventory(),
    getHolders(),
    getSettings(),
  ])

  const variantMap = new Map<string, VariantStockSummary>()

  for (const row of inventory) {
    if (!row.variant || !row.variant.is_active) continue
    const product = row.variant.product as Product
    if (!product?.is_active) continue

    if (!variantMap.has(row.variant_id)) {
      variantMap.set(row.variant_id, {
        variant: row.variant as Variant,
        product,
        total: 0,
        byHolder: [],
        isLow: false,
      })
    }

    const summary = variantMap.get(row.variant_id)!
    summary.total += row.quantity
    summary.byHolder.push({ holder: row.holder as Holder, quantity: row.quantity })
  }

  const summaries = Array.from(variantMap.values()).map(s => ({
    ...s,
    isLow: s.total < settings.low_stock_threshold,
  }))

  summaries.sort((a, b) =>
    a.product.name.localeCompare(b.product.name) || a.variant.name.localeCompare(b.variant.name)
  )

  return { summaries, holders, settings }
}
