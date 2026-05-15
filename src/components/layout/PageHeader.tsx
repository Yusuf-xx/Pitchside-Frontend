import { ArrowLeft } from 'lucide-react'
import { InkHeader } from '@/components/layout/InkHeader'
import { InkIconLink } from '@/components/layout/InkIconButton'
import { InkTitle } from '@/components/layout/InkTitle'
import { cn } from '@/shared/lib/cn'

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  backTo = '..',
  right,
  pb = 'pb-10',
}: {
  eyebrow?: string
  title: string
  subtitle?: string
  backTo?: string
  right?: React.ReactNode
  pb?: string
}) {
  return (
    <InkHeader pb={pb}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <InkIconLink to={backTo} ariaLabel="Go back" className="mt-0.5">
            <ArrowLeft className="h-5 w-5 text-white" />
          </InkIconLink>
          <InkTitle
            className="min-w-0"
            eyebrow={eyebrow}
            title={title.toUpperCase()}
            subtitle={subtitle}
          />
        </div>
        {right}
      </div>
    </InkHeader>
  )
}

export function PageBody({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('flex flex-col gap-6 px-5 pb-10 pt-6 lg:mx-auto lg:max-w-6xl lg:px-8', className)}>{children}</div>
}
