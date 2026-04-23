'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { logSale } from '@/lib/actions'
import type { Holder, Inventory, SalesChannel, Variant } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

const CHANNELS: { value: SalesChannel; label: string }[] = [
  { value: 'tiktok', label: 'TikTok' },
  { value: 'shopee', label: 'Shopee' },
  { value: 'website', label: 'Website' },
]

interface Props {
  holders: Holder[]
  variants: Variant[]
  inventory: Inventory[]
  lowStockThreshold: number
}

export function SaleForm({ holders, variants, inventory, lowStockThreshold }: Props) {
  const router = useRouter()
  const [holderId, setHolderId] = useState('')
  const [variantId, setVariantId] = useState('')
  const [channel, setChannel] = useState<SalesChannel | ''>('')
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(false)

  const currentStock = inventory.find(
    i => i.holder_id === holderId && i.variant_id === variantId
  )?.quantity ?? null

  // Group variants by product for the dropdown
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!holderId || !variantId || !channel) return
    setLoading(true)

    const result = await logSale({
      holder_id: holderId,
      variant_id: variantId,
      quantity,
      channel: channel as SalesChannel,
    })

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success(`Sale logged: ${quantity} unit${quantity > 1 ? 's' : ''} via ${channel}`)
      setQuantity(1)
      router.refresh()
    }
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label>Holder (who made the sale?)</Label>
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
          <CardContent className="py-3 px-4 flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Stock on hand</span>
            <Badge variant={currentStock < lowStockThreshold ? 'destructive' : 'secondary'}>
              {currentStock} units
            </Badge>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        <Label>Channel</Label>
        <Select value={channel} onValueChange={v => v && setChannel(v as SalesChannel)} required>
          <SelectTrigger><SelectValue placeholder="Select channel…" /></SelectTrigger>
          <SelectContent>
            {CHANNELS.map(c => (
              <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="quantity">Quantity</Label>
        <Input
          id="quantity"
          type="number"
          min={1}
          max={currentStock ?? undefined}
          value={quantity}
          onChange={e => setQuantity(Number(e.target.value))}
          required
        />
      </div>

      <Button
        type="submit"
        className="w-full"
        disabled={loading || !holderId || !variantId || !channel || quantity < 1}
      >
        {loading ? 'Saving…' : 'Log Sale'}
      </Button>
    </form>
  )
}
