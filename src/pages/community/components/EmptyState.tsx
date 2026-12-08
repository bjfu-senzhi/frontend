import { Sprout } from 'lucide-react'

export function EmptyState({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed bg-white/70 px-6 py-16 text-center">
      <span className="mb-4 grid size-12 place-items-center rounded-full bg-emerald-50 text-emerald-700">
        <Sprout className="size-6" />
      </span>
      <h3 className="font-medium">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">{description}</p>
    </div>
  )
}
