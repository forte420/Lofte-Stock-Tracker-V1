'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { SalesChannel } from './types'

export async function logSale(data: {
  holder_id: string
  variant_id: string
  quantity: number
  channel: SalesChannel
}) {
  const supabase = await createClient()

  // Check sufficient stock
  const { data: inv } = await supabase
    .from('inventory')
    .select('quantity')
    .eq('holder_id', data.holder_id)
    .eq('variant_id', data.variant_id)
    .single()

  const current = inv?.quantity ?? 0
  if (current < data.quantity) {
    return { error: `Insufficient stock. ${data.holder_id} only has ${current} units.` }
  }

  const { error: updateError } = await supabase
    .from('inventory')
    .update({ quantity: current - data.quantity, updated_at: new Date().toISOString() })
    .eq('holder_id', data.holder_id)
    .eq('variant_id', data.variant_id)

  if (updateError) return { error: updateError.message }

  await supabase.from('stock_events').insert({
    event_type: 'sale',
    variant_id: data.variant_id,
    from_holder_id: data.holder_id,
    quantity: data.quantity,
    channel: data.channel,
  })

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function logIntake(items: { holder_id: string; variant_id: string; quantity: number }[]) {
  if (items.length === 0) return { error: 'No items to intake.' }

  const supabase = await createClient()

  for (const item of items) {
    if (item.quantity <= 0) continue

    const { data: inv } = await supabase
      .from('inventory')
      .select('quantity')
      .eq('holder_id', item.holder_id)
      .eq('variant_id', item.variant_id)
      .single()

    const current = inv?.quantity ?? 0

    await supabase
      .from('inventory')
      .upsert(
        { holder_id: item.holder_id, variant_id: item.variant_id, quantity: current + item.quantity, updated_at: new Date().toISOString() },
        { onConflict: 'holder_id,variant_id' }
      )

    await supabase.from('stock_events').insert({
      event_type: 'intake',
      variant_id: item.variant_id,
      to_holder_id: item.holder_id,
      quantity: item.quantity,
    })
  }

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function logTransfer(data: {
  from_holder_id: string
  to_holder_id: string
  variant_id: string
  quantity: number
}) {
  const supabase = await createClient()

  const { data: fromInv } = await supabase
    .from('inventory')
    .select('quantity')
    .eq('holder_id', data.from_holder_id)
    .eq('variant_id', data.variant_id)
    .single()

  const fromQty = fromInv?.quantity ?? 0
  if (fromQty < data.quantity) {
    return { error: `Insufficient stock. Source holder only has ${fromQty} units.` }
  }

  const { data: toInv } = await supabase
    .from('inventory')
    .select('quantity')
    .eq('holder_id', data.to_holder_id)
    .eq('variant_id', data.variant_id)
    .single()

  const toQty = toInv?.quantity ?? 0

  await supabase
    .from('inventory')
    .update({ quantity: fromQty - data.quantity, updated_at: new Date().toISOString() })
    .eq('holder_id', data.from_holder_id)
    .eq('variant_id', data.variant_id)

  await supabase
    .from('inventory')
    .upsert(
      { holder_id: data.to_holder_id, variant_id: data.variant_id, quantity: toQty + data.quantity, updated_at: new Date().toISOString() },
      { onConflict: 'holder_id,variant_id' }
    )

  await supabase.from('stock_events').insert({
    event_type: 'transfer',
    variant_id: data.variant_id,
    from_holder_id: data.from_holder_id,
    to_holder_id: data.to_holder_id,
    quantity: data.quantity,
  })

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function logAdjustment(data: {
  holder_id: string
  variant_id: string
  new_quantity: number
  notes: string
}) {
  if (!data.notes.trim()) return { error: 'Notes are required for adjustments.' }

  const supabase = await createClient()

  const { data: inv } = await supabase
    .from('inventory')
    .select('quantity')
    .eq('holder_id', data.holder_id)
    .eq('variant_id', data.variant_id)
    .single()

  const current = inv?.quantity ?? 0
  const delta = Math.abs(data.new_quantity - current)

  if (delta === 0) return { error: 'New quantity is the same as current quantity.' }

  await supabase
    .from('inventory')
    .upsert(
      { holder_id: data.holder_id, variant_id: data.variant_id, quantity: data.new_quantity, updated_at: new Date().toISOString() },
      { onConflict: 'holder_id,variant_id' }
    )

  await supabase.from('stock_events').insert({
    event_type: 'adjustment',
    variant_id: data.variant_id,
    from_holder_id: data.holder_id,
    quantity: delta,
    notes: data.notes,
  })

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function saveSettings(data: {
  low_stock_threshold: number
  default_allocations: { a: number; b: number; c: number }
}) {
  const supabase = await createClient()

  await supabase.from('settings').upsert({ key: 'low_stock_threshold', value: data.low_stock_threshold })
  await supabase.from('settings').upsert({ key: 'default_allocations', value: data.default_allocations })

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function saveHolder(id: string, name: string, role_description: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('holders').update({ name, role_description }).eq('id', id)
  if (error) return { error: error.message }
  revalidatePath('/', 'layout')
  return { success: true }
}

export async function saveProduct(id: string | null, name: string) {
  const supabase = await createClient()
  if (id) {
    await supabase.from('products').update({ name }).eq('id', id)
  } else {
    await supabase.from('products').insert({ name })
  }
  revalidatePath('/', 'layout')
  return { success: true }
}

export async function toggleProductActive(id: string, is_active: boolean) {
  const supabase = await createClient()
  await supabase.from('products').update({ is_active }).eq('id', id)
  revalidatePath('/', 'layout')
  return { success: true }
}

export async function saveVariant(id: string | null, product_id: string, name: string, sku: string) {
  const supabase = await createClient()
  if (id) {
    await supabase.from('variants').update({ name, sku: sku || null }).eq('id', id)
  } else {
    const { data: variant } = await supabase
      .from('variants')
      .insert({ product_id, name, sku: sku || null })
      .select()
      .single()

    if (variant) {
      const { data: holders } = await supabase.from('holders').select('id')
      if (holders) {
        await supabase.from('inventory').insert(
          holders.map(h => ({ holder_id: h.id, variant_id: variant.id, quantity: 0 }))
        )
      }
    }
  }
  revalidatePath('/', 'layout')
  return { success: true }
}

export async function toggleVariantActive(id: string, is_active: boolean) {
  const supabase = await createClient()
  await supabase.from('variants').update({ is_active }).eq('id', id)
  revalidatePath('/', 'layout')
  return { success: true }
}
