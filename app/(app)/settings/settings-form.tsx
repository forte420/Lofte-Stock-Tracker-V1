'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { saveSettings, saveHolder, saveProduct, toggleProductActive, saveVariant, toggleVariantActive } from '@/lib/actions'
import type { Holder, Product, Settings, Variant } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { Plus, Pencil, Check, X } from 'lucide-react'

interface Props {
  settings: Settings
  holders: Holder[]
  products: Product[]
  variants: Variant[]
}

export function SettingsForm({ settings, holders, products, variants }: Props) {
  const router = useRouter()

  // Thresholds & allocations
  const [threshold, setThreshold] = useState(settings.low_stock_threshold)
  const [alloc, setAlloc] = useState(settings.default_allocations)
  const allocSum = Math.round((alloc.a + alloc.b + alloc.c) * 100)

  async function saveGeneralSettings() {
    if (allocSum !== 100) { toast.error('Allocations must sum to 100%'); return }
    await saveSettings({ low_stock_threshold: threshold, default_allocations: alloc })
    toast.success('Settings saved')
    router.refresh()
  }

  // Holders edit
  const [holderEdits, setHolderEdits] = useState<Record<string, { name: string; role: string }>>({})

  function editHolder(h: Holder) {
    setHolderEdits(prev => ({ ...prev, [h.id]: { name: h.name, role: h.role_description } }))
  }

  async function saveHolderEdit(id: string) {
    const edit = holderEdits[id]
    if (!edit) return
    const result = await saveHolder(id, edit.name, edit.role)
    if (result.error) toast.error(result.error)
    else {
      toast.success('Holder updated')
      setHolderEdits(prev => { const n = { ...prev }; delete n[id]; return n })
      router.refresh()
    }
  }

  // Products
  const [newProductName, setNewProductName] = useState('')
  const [productEdits, setProductEdits] = useState<Record<string, string>>({})

  async function addProduct() {
    if (!newProductName.trim()) return
    await saveProduct(null, newProductName.trim())
    toast.success('Product added')
    setNewProductName('')
    router.refresh()
  }

  async function saveProductEdit(id: string) {
    const name = productEdits[id]
    if (!name?.trim()) return
    await saveProduct(id, name.trim())
    toast.success('Product updated')
    setProductEdits(prev => { const n = { ...prev }; delete n[id]; return n })
    router.refresh()
  }

  // Variants
  const [newVariant, setNewVariant] = useState<{ productId: string; name: string; sku: string } | null>(null)
  const [variantEdits, setVariantEdits] = useState<Record<string, { name: string; sku: string }>>({})

  async function addVariant() {
    if (!newVariant || !newVariant.name.trim()) return
    await saveVariant(null, newVariant.productId, newVariant.name.trim(), newVariant.sku.trim())
    toast.success('Variant added')
    setNewVariant(null)
    router.refresh()
  }

  async function saveVariantEdit(id: string) {
    const edit = variantEdits[id]
    if (!edit?.name.trim()) return
    const variant = variants.find(v => v.id === id)
    if (!variant) return
    await saveVariant(id, variant.product_id, edit.name.trim(), edit.sku.trim())
    toast.success('Variant updated')
    setVariantEdits(prev => { const n = { ...prev }; delete n[id]; return n })
    router.refresh()
  }

  return (
    <div className="space-y-8">
      {/* General settings */}
      <Card>
        <CardHeader><CardTitle>General</CardTitle></CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label>Low Stock Threshold (units)</Label>
            <Input
              type="number"
              min={0}
              value={threshold}
              onChange={e => setThreshold(Number(e.target.value))}
              className="w-32"
            />
            <p className="text-xs text-muted-foreground">A variant shows a red badge when total stock drops below this.</p>
          </div>

          <Separator />

          <div className="space-y-3">
            <Label>Default Intake Allocation</Label>
            <p className="text-xs text-muted-foreground">Percentages used to pre-fill the Stock Intake form.</p>
            <div className="grid grid-cols-3 gap-3">
              {(['a', 'b', 'c'] as const).map((key, i) => (
                <div key={key} className="space-y-1">
                  <Label className="text-xs">{holders[i]?.name ?? `Person ${key.toUpperCase()}`}</Label>
                  <div className="flex items-center gap-1">
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={Math.round(alloc[key] * 100)}
                      onChange={e => setAlloc(prev => ({ ...prev, [key]: Number(e.target.value) / 100 }))}
                      className="w-20"
                    />
                    <span className="text-sm">%</span>
                  </div>
                </div>
              ))}
            </div>
            {allocSum !== 100 && (
              <p className="text-xs text-destructive">Must sum to 100% (currently {allocSum}%)</p>
            )}
          </div>

          <Button onClick={saveGeneralSettings} disabled={allocSum !== 100}>Save General Settings</Button>
        </CardContent>
      </Card>

      {/* Holders */}
      <Card>
        <CardHeader><CardTitle>Holders</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {holders.map(h => {
            const editing = holderEdits[h.id]
            return (
              <div key={h.id} className="flex items-start gap-2">
                {editing ? (
                  <>
                    <div className="flex-1 space-y-1">
                      <Input
                        value={editing.name}
                        onChange={e => setHolderEdits(prev => ({ ...prev, [h.id]: { ...prev[h.id], name: e.target.value } }))}
                        placeholder="Name"
                        className="h-8 text-sm"
                      />
                      <Input
                        value={editing.role}
                        onChange={e => setHolderEdits(prev => ({ ...prev, [h.id]: { ...prev[h.id], role: e.target.value } }))}
                        placeholder="Role description"
                        className="h-8 text-sm"
                      />
                    </div>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => saveHolderEdit(h.id)}><Check className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setHolderEdits(prev => { const n = { ...prev }; delete n[h.id]; return n })}><X className="h-4 w-4" /></Button>
                  </>
                ) : (
                  <>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{h.name}</p>
                      <p className="text-xs text-muted-foreground">{h.role_description}</p>
                    </div>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => editHolder(h)}><Pencil className="h-4 w-4" /></Button>
                  </>
                )}
              </div>
            )
          })}
        </CardContent>
      </Card>

      {/* Products & Variants */}
      <Card>
        <CardHeader><CardTitle>Products &amp; Variants</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          {products.map(p => {
            const pvs = variants.filter(v => v.product_id === p.id)
            const editingProduct = productEdits[p.id]

            return (
              <div key={p.id} className="space-y-2">
                <div className="flex items-center gap-2">
                  {editingProduct !== undefined ? (
                    <>
                      <Input
                        value={editingProduct}
                        onChange={e => setProductEdits(prev => ({ ...prev, [p.id]: e.target.value }))}
                        className="h-8 text-sm font-medium flex-1"
                      />
                      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => saveProductEdit(p.id)}><Check className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setProductEdits(prev => { const n = { ...prev }; delete n[p.id]; return n })}><X className="h-4 w-4" /></Button>
                    </>
                  ) : (
                    <>
                      <span className="font-medium text-sm flex-1">{p.name}</span>
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setProductEdits(prev => ({ ...prev, [p.id]: p.name }))}><Pencil className="h-3 w-3" /></Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs"
                        onClick={() => { toggleProductActive(p.id, !p.is_active); router.refresh() }}
                      >
                        {p.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </>
                  )}
                </div>

                <div className="ml-4 space-y-1">
                  {pvs.map(v => {
                    const editingVariant = variantEdits[v.id]
                    return (
                      <div key={v.id} className="flex items-center gap-2">
                        {editingVariant !== undefined ? (
                          <>
                            <Input
                              value={editingVariant.name}
                              onChange={e => setVariantEdits(prev => ({ ...prev, [v.id]: { ...prev[v.id], name: e.target.value } }))}
                              placeholder="Variant name"
                              className="h-7 text-xs flex-1"
                            />
                            <Input
                              value={editingVariant.sku}
                              onChange={e => setVariantEdits(prev => ({ ...prev, [v.id]: { ...prev[v.id], sku: e.target.value } }))}
                              placeholder="SKU (optional)"
                              className="h-7 text-xs w-28"
                            />
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => saveVariantEdit(v.id)}><Check className="h-3 w-3" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setVariantEdits(prev => { const n = { ...prev }; delete n[v.id]; return n })}><X className="h-3 w-3" /></Button>
                          </>
                        ) : (
                          <>
                            <span className={`text-xs flex-1 ${!v.is_active ? 'line-through text-muted-foreground' : ''}`}>
                              {v.name} {v.sku && <span className="text-muted-foreground">({v.sku})</span>}
                            </span>
                            {!v.is_active && <Badge variant="outline" className="text-xs">Inactive</Badge>}
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setVariantEdits(prev => ({ ...prev, [v.id]: { name: v.name, sku: v.sku ?? '' } }))}><Pencil className="h-3 w-3" /></Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 text-xs"
                              onClick={() => { toggleVariantActive(v.id, !v.is_active); router.refresh() }}
                            >
                              {v.is_active ? 'Hide' : 'Show'}
                            </Button>
                          </>
                        )}
                      </div>
                    )
                  })}

                  {newVariant?.productId === p.id ? (
                    <div className="flex items-center gap-2 mt-1">
                      <Input
                        value={newVariant.name}
                        onChange={e => setNewVariant(prev => prev ? { ...prev, name: e.target.value } : null)}
                        placeholder="Variant name"
                        className="h-7 text-xs flex-1"
                        autoFocus
                      />
                      <Input
                        value={newVariant.sku}
                        onChange={e => setNewVariant(prev => prev ? { ...prev, sku: e.target.value } : null)}
                        placeholder="SKU (optional)"
                        className="h-7 text-xs w-28"
                      />
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={addVariant}><Check className="h-3 w-3" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setNewVariant(null)}><X className="h-3 w-3" /></Button>
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs text-muted-foreground"
                      onClick={() => setNewVariant({ productId: p.id, name: '', sku: '' })}
                    >
                      <Plus className="h-3 w-3 mr-1" />Add variant
                    </Button>
                  )}
                </div>
                <Separator />
              </div>
            )
          })}

          {/* Add new product */}
          <div className="flex gap-2">
            <Input
              value={newProductName}
              onChange={e => setNewProductName(e.target.value)}
              placeholder="New product name…"
              className="h-8 text-sm"
              onKeyDown={e => e.key === 'Enter' && addProduct()}
            />
            <Button size="sm" onClick={addProduct} disabled={!newProductName.trim()}>
              <Plus className="h-4 w-4 mr-1" />Add Product
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
