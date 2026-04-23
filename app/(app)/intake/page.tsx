import { getHolders, getVariants, getSettings } from '@/lib/data'
import { IntakeForm } from './intake-form'

export const revalidate = 0

export default async function IntakePage() {
  const [holders, variants, settings] = await Promise.all([
    getHolders(),
    getVariants(),
    getSettings(),
  ])

  return (
    <div className="p-4 md:p-6 max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Stock Intake</h1>
      <IntakeForm holders={holders} variants={variants} settings={settings} />
    </div>
  )
}
