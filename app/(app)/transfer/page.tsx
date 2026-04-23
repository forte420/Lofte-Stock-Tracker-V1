import { getHolders, getVariants, getInventory } from '@/lib/data'
import { TransferForm } from './transfer-form'

export const revalidate = 0

export default async function TransferPage() {
  const [holders, variants, inventory] = await Promise.all([
    getHolders(),
    getVariants(),
    getInventory(),
  ])

  return (
    <div className="p-4 md:p-6 max-w-lg">
      <h1 className="text-2xl font-bold mb-6">Transfer Stock</h1>
      <TransferForm holders={holders} variants={variants} inventory={inventory} />
    </div>
  )
}
