'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { logTransfer } from '@/lib/actions'
import type { Holder, Inventory, Variant } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { ArrowRight } from 'lucide-react'

interface Props {
  holders: Holder[]
  variants: Variant[]
  inventory: Inventory[]
}

export function TransferForm({ holders, variants, inventory }: Props) {
  const router = useRouter()
  const [fromId, setFromId] = useState('')
  const [toId, setToId] = useState('')
  const [variantId, setVariantId] = useState('')
  const [quantity, setQuantity] = useState(1)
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

  const fromStock = inventory.find(i => i.holder_id === fromId && i.variant_id === variantId)?.quantity ?? null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!fromId || !toId || !variantId || fromId === toId) return
    setLoading(true)

    const result = await logTransfer({
      from_holder_id: fromId,
      to_holder_id: toId,
      variant_id: variantId,
      quantity,
    })

    if (result.error) {
      toast.error(result.error)
    } else {
      const fromName = holders.find(h => h.id === fromId)?.name
      const toName = holders.find(h => h.id === toId)?.name
      toast.success(`Transferred ${quantity} unit${quantity > 1 ? 's' : ''} from ${fromName} → ${toName}`)
      setQuantity(1)
      router.refresh()
    }
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-end">
        <div className="space-y-2">
          <Label>From</Label>
          <Select value={fromId} onValueChange={v => v && setFromId(v)} required>
            <SelectTrigger><SelectValue placeholder="From…" /></SelectTrigger>
            <SelectContent>
              {holders.map(h => (
                <SelectItem key={h.id} value={h.id} disabled={h.id === toId}>{h.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <ArrowRight className="h-4 w-4 mb-3 text-muted-foreground" />
        <div className="space-y-2">
          <Label>To</Label>
          <Select value={toId} onValueChange={v => v && setToId(v)} required>
            <SelectTrigger><SelectValue placeholder="To…" /></SelectTrigger>
            <SelectContent>
              {holders.map(h => (
                <SelectItem key={h.id} value={h.id} disabled={h.id === fromId}>{h.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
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

      {fromId && variantId && fromStock !== null && (
        <Card className="bg-muted/50">
          <CardContent className="py-3 px-4 text-sm">
            <span className="text-muted-foreground">{holders.find(h => h.id === fromId)?.name} has </span>
            <span className="font-semibold">{fromStock} units</span>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        <Label htmlFor="qty">Quantity</Label>
        <Input
          id="qty"
          type="number"
          min={1}
          max={fromStock ?? undefined}
          value={quantity}
          onChange={e => setQuantity(Number(e.target.value))}
          required
        />
      </div>

      <Button
        type="submit"
        className="w-full"
        disabled={loading || !fromId || !toId || !variantId || fromId === toId || quantity < 1}
      >
        {loading ? 'Saving…' : 'Confirm Transfer'}
      </Button>
    </form>
  )
}
