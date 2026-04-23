import { getDashboardData } from '@/lib/data'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ShoppingCart, PackagePlus, ArrowLeftRight, AlertTriangle } from 'lucide-react'

export const revalidate = 0

export default async function DashboardPage() {
  const { summaries, holders, settings } = await getDashboardData()

  const lowStockItems = summaries.filter(s => s.isLow)

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="flex gap-2">
          <Link href="/sale" className={cn(buttonVariants({ size: 'sm' }), 'inline-flex items-center')}>
            <ShoppingCart className="h-4 w-4 mr-1" />Log Sale
          </Link>
          <Link href="/intake" className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'inline-flex items-center')}>
            <PackagePlus className="h-4 w-4 mr-1" />Intake
          </Link>
          <Link href="/transfer" className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'inline-flex items-center')}>
            <ArrowLeftRight className="h-4 w-4 mr-1" />Transfer
          </Link>
        </div>
      </div>

      {/* Low stock alerts */}
      {lowStockItems.length > 0 && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-4 w-4" />
              Low Stock Alert (threshold: {settings.low_stock_threshold} units)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {lowStockItems.map(s => (
                <Badge key={s.variant.id} variant="destructive">
                  {s.product.name} — {s.variant.name}: {s.total} left
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Total SKUs</p>
            <p className="text-2xl font-bold">{summaries.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Total Units</p>
            <p className="text-2xl font-bold">{summaries.reduce((a, s) => a + s.total, 0)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Low Stock Items</p>
            <p className={`text-2xl font-bold ${lowStockItems.length > 0 ? 'text-destructive' : ''}`}>
              {lowStockItems.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Holders</p>
            <p className="text-2xl font-bold">{holders.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Per-holder inventory table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Inventory by Variant &amp; Holder</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Variant</TableHead>
                  {holders.map(h => (
                    <TableHead key={h.id} className="text-right">{h.name}</TableHead>
                  ))}
                  <TableHead className="text-right font-semibold">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summaries.map(s => (
                  <TableRow key={s.variant.id}>
                    <TableCell className="font-medium">{s.product.name}</TableCell>
                    <TableCell className="text-muted-foreground">{s.variant.name}</TableCell>
                    {holders.map(h => {
                      const holding = s.byHolder.find(bh => bh.holder.id === h.id)
                      const qty = holding?.quantity ?? 0
                      return (
                        <TableCell key={h.id} className="text-right">
                          <span className={qty === 0 ? 'text-muted-foreground' : ''}>{qty}</span>
                        </TableCell>
                      )
                    })}
                    <TableCell className="text-right font-semibold">
                      <span className={s.isLow ? 'text-destructive' : ''}>
                        {s.total}
                        {s.isLow && ' ⚠'}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
                {summaries.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={holders.length + 3} className="text-center text-muted-foreground py-8">
                      No inventory data yet. Start by logging a stock intake.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
