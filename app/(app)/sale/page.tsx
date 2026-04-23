import { getHolders, getVariants, getInventory, getSettings } from '@/lib/data'
import { SaleForm } from './sale-form'

export const revalidate = 0

export default async function SalePage() {
  const [holders, variants, inventory, settings] = await Promise.all([
    getHolders(),
    getVariants(),
    getInventory(),
    getSettings(),
  ])

  return (
    <div className="p-4 md:p-6 max-w-lg">
      <h1 className="text-2xl font-bold mb-6">Log Sale</h1>
      <SaleForm
        holders={holders}
        variants={variants}
        inventory={inventory}
        lowStockThreshold={settings.low_stock_threshold}
      />
    </div>
  )
}
