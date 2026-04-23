import { getSettings, getHolders, getProducts, getAllVariants } from '@/lib/data'
import { SettingsForm } from './settings-form'

export const revalidate = 0

export default async function SettingsPage() {
  const [settings, holders, products, variants] = await Promise.all([
    getSettings(),
    getHolders(),
    getProducts(),
    getAllVariants(),
  ])

  // getAllVariants includes inactive ones too — pass all products (active only)
  return (
    <div className="p-4 md:p-6 max-w-2xl space-y-8">
      <h1 className="text-2xl font-bold">Settings</h1>
      <SettingsForm
        settings={settings}
        holders={holders}
        products={products}
        variants={variants}
      />
    </div>
  )
}
