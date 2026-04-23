'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { logIntake } from '@/lib/actions'
import type { Holder, Settings, Variant } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

interface Props {
  holders: Holder[]
  variants: Variant[]
  settings: Settings
}

type Allocation = { [holderId: string]: number }

export function IntakeForm({ holders, variants, settings }: Props) {
  const router = useRouter()
  const [variantId, setVariantId] = useState('')
  const [total, setTotal] = useState<number | ''>('')
  const [allocations, setAllocations] = useState<Allocation>({})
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

  function computeAllocations(totalQty: number): Allocation {
    const alloc = settings.default_allocations
    const keys: ('a' | 'b' | 'c')[] = ['a', 'b', 'c']
    const result: Allocation = {}
    let remaining = totalQty

    holders.forEach((h, i) => {
      const key = keys[i] ?? 'c'
      const pct = alloc[key] ?? 0
      const qty = i < holders.length - 1 ? Math.floor(totalQty * pct) : remaining
      result[h.id] = qty
      remaining -= qty
    })
    return result
  }

  function handleTotalChange(val: number | '') {
    setTotal(val)
    if (val !== '' && val > 0) {
      setAllocations(computeAllocations(val))
    } else {
      setAllocations({})
    }
  }

  const allocSum = Object.values(allocations).reduce((a, b) => a + b, 0)
  const totalNum = typeof total === 'number' ? total : 0
  const allocationValid = totalNum > 0 && allocSum === totalNum

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!variantId || !allocationValid) return
    setLoading(true)

    const items = holders
      .filter(h => (allocations[h.id] ?? 0) > 0)
      .map(h => ({ holder_id: h.id, variant_id: variantId, quantity: allocations[h.id] }))

    const result = await logIntake(items)

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success(`Intake logged: ${totalNum} units received`)
      setVariantId('')
      setTotal('')
      setAllocations({})
      router.refresh()
    }
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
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

      <div className="space-y-2">
        <Label htmlFor="total">Total Quantity Received</Label>
        <Input
          id="total"
          type="number"
          min={1}
          value={total}
          onChange={e => handleTotalChange(e.target.value === '' ? '' : Number(e.target.value))}
          required
        />
      </div>

      {totalNum > 0 && holders.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Allocation per Holder</CardTitle>
            <p className="text-xs text-muted-foreground">
              Based on default split ({Math.round(settings.default_allocations.a * 100)}% / {Math.round(settings.default_allocations.b * 100)}% / {Math.round(settings.default_allocations.c * 100)}%). Edit as needed.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            {holders.map(h => (
              <div key={h.id} className="flex items-center gap-3">
                <Label className="w-24 shrink-0 text-sm">{h.name}</Label>
                <Input
                  type="number"
                  min={0}
                  value={allocations[h.id] ?? 0}
                  onChange={e => setAllocations(prev => ({ ...prev, [h.id]: Number(e.target.value) }))}
                  className="w-24"
                />
                <span className="text-xs text-muted-foreground">
                  {totalNum > 0 ? Math.round(((allocations[h.id] ?? 0) / totalNum) * 100) : 0}%
                </span>
              </div>
            ))}
            <Separator />
            <div className="flex items-center gap-3">
              <span className="w-24 text-sm font-medium">Total</span>
              <span className={`w-24 text-center font-semibold ${!allocationValid && totalNum > 0 ? 'text-destructive' : 'text-green-600'}`}>
                {allocSum} / {totalNum}
              </span>
              {!allocationValid && totalNum > 0 && (
                <span className="text-xs text-destructive">Must equal total</span>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <Button
        type="submit"
        className="w-full"
        disabled={loading || !variantId || !allocationValid}
      >
        {loading ? 'Saving…' : 'Confirm Intake'}
      </Button>
    </form>
  )
}
