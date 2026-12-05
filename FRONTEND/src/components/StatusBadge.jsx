import { Badge } from '@/components/ui/badge'
import { TONE_BADGE, TONE_DOT } from '@/lib/labels'
import { cn } from '@/lib/utils'

export function StatusDot({'data-testid': dataTestId, tone, className }) {
  return <span data-testid={dataTestId} aria-hidden className={cn('inline-block size-2.5 shrink-0 rounded-full', TONE_DOT[tone], className)} />
}

// Plakietka stanu z kolorową kropką, np. „● Działa”
export default function StatusBadge({ 'data-testid': dataTestId, tone, children, className }) {
  return (
    <Badge data-testid={dataTestId} className={cn('gap-1.5', TONE_BADGE[tone], className)}>
      <StatusDot data-testid={`status-dot-${dataTestId}`} tone={tone} className="size-1.5" />
      {children}
    </Badge>
  )
}
