import { getStockEvents, getHolders, getVariants } from '@/lib/data'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { EventType, SalesChannel } from '@/lib/types'

export const revalidate = 0

const EVENT_LABELS: Record<EventType, string> = {
  intake: 'Intake',
  sale: 'Sale',
  transfer: 'Transfer',
  adjustment: 'Adjustment',
}

const EVENT_COLORS: Record<EventType, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  intake: 'default',
  sale: 'destructive',
  transfer: 'secondary',
  adjustment: 'outline',
}

const CHANNEL_LABELS: Record<SalesChannel, string> = {
  tiktok: 'TikTok',
  shopee: 'Shopee',
  website: 'Website',
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('en-SG', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

export default async function HistoryPage() {
  const events = await getStockEvents(200)

  return (
    <div className="p-4 md:p-6 space-y-4">
      <h1 className="text-2xl font-bold">History</h1>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Product / Variant</TableHead>
                <TableHead>From</TableHead>
                <TableHead>To</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map(ev => {
                const variant = ev.variant as { name: string; product?: { name: string } } | undefined
                return (
                  <TableRow key={ev.id}>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDate(ev.created_at)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={EVENT_COLORS[ev.event_type]}>
                        {EVENT_LABELS[ev.event_type]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      <span className="font-medium">{variant?.product?.name}</span>
                      <span className="text-muted-foreground"> — {variant?.name}</span>
                    </TableCell>
                    <TableCell className="text-sm">
                      {(ev.from_holder as { name: string } | undefined)?.name ?? '—'}
                    </TableCell>
                    <TableCell className="text-sm">
                      {(ev.to_holder as { name: string } | undefined)?.name ?? '—'}
                    </TableCell>
                    <TableCell className="text-right font-medium">{ev.quantity}</TableCell>
                    <TableCell className="text-sm">
                      {ev.channel ? CHANNEL_LABELS[ev.channel] : '—'}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[180px] truncate">
                      {ev.notes ?? ''}
                    </TableCell>
                  </TableRow>
                )
              })}
              {events.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    No events yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
