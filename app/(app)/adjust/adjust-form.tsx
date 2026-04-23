'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { logAdjustment } from '@/lib/actions'
import type { Holder, Inventory, Variant } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'

interface Props {
  holders: Holder[]
  variants: Variant[]
  inventory: Inventory[]
}

export function AdjustForm({ holders, variants, inventory }: Props) {
  const router = useRouter()
  const [holderId, setHolderId] = useState('')
  const [variantId, setVariantId] = useState('')
  const [newQty, setNewQty] = useState<number | ''>('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)

  const grouped = variants.reduce<Record<string, { productName: string; variants: Variant[] }>>(
    (acc, v) => {
      const pId = v.product_id
      const productName = (v.product as { name: string } | undefined)?.name ?? 'Unknown'
      if (!acc[pId]) acc[pId] = { productName, variants: [] }
      acc[pId].variants.push(v)
      return acc
    },
    {}
  )

  const currentStock = inventory.find(
    i => i.holder_id === holderId && i.variant_id === variantId
  )?.quantity ?? null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!holderId || !variantId || newQty === '' || !notes.trim()) return
    setLoading(true)

    const result = await logAdjustment({
      holder_id: holderId,
      variant_id: variantId,
      new_quantity: newQty,
      notes,
    })

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success('Adjustment saved')
      setNewQty('')
      setNotes('')
      router.refresh()
    }
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label>Holder</Label>
        <Select value={holderId} onValueChange={v => v && setHolderId(v)} required>
          <SelectTrigger><SelectValue placeholder="Select holder…" /></SelectTrigger>
          <SelectContent>
            {holders.map(h => (
              <SelectItem key={h.id} value={h.id}>{h.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Product &amp; Variant</Label>
        <Select value={variantId} onValueChange={v => v && setVariantId(v)} required>
          <SelectTrigger><SelectValue placeholder="Select variant…" /></SelectTrigger>
          <SelectContent>
            {Object.values(grouped).map(({ productName, variants: pvs }) => (
              <div key={productName}>
                <div className="px-2 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  {productName}
                </div>
                {pvs.map(v => (
                  <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>
                ))}
              </div>
            ))}
          </SelectContent>
        </Select>
      </div>

      {holderId && variantId && currentStock !== null && (
        <Card className="bg-muted/50">
          <CardContent className="py-3 px-4 text-sm">
            <span className="text-muted-foreground">Current stock: </span>
            <span className="font-semibold">{currentStock} units</span>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        <Label htmlFor="new-qty">New Quantity (absolute)</Label>
        <Input
          id="new-qty"
          type="number"
          min={0}
          value={newQty}
          onChange={e => setNewQty(e.target.value === '' ? '' : Number(e.target.value))}
          required
        />
        {currentStock !== null && newQty !== '' && (
          <p className="text-xs text-muted-foreground">
            Delta: {newQty > currentStock ? '+' : ''}{Number(newQty) - currentStock} units
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">
          Notes <span className="text-destructive">*</span>
        </Label>
        <Input
          id="notes"
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Reason for adjustment (e.g. physical recount on 23 Apr)"
          required
        />
        <p className="text-xs text-muted-foreground">Required. This will appear in the audit history.</p>
      </div>

      <Button
        type="submit"
        className="w-full"
        disabled={loading || !holderId || !variantId || newQty === '' || !notes.trim()}
      >
        {loading ? 'Saving…' : 'Save Adjustment'}
      </Button>
    </form>
  )
}
