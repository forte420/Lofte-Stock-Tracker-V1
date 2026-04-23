import { getHolders, getVariants, getInventory } from '@/lib/data'
import { AdjustForm } from './adjust-form'

export const revalidate = 0

export default async function AdjustPage() {
  const [holders, variants, inventory] = await Promise.all([
    getHolders(),
    getVariants(),
    getInventory(),
  ])

  return (
    <div className="p-4 md:p-6 max-w-lg">
      <h1 className="text-2xl font-bold mb-2">Manual Adjustment</h1>
      <p className="text-sm text-muted-foreground mb-6">
        Use this to correct stock after a physical recount. A note is required.
      </p>
      <AdjustForm holders={holders} variants={variants} inventory={inventory} />
    </div>
  )
}
