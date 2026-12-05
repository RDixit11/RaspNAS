import { ArrowRight, FolderOpen, HardDrive, PenLine } from 'lucide-react'
import { Link } from 'react-router-dom'
import ErrorAlert from '@/components/ErrorAlert'
import Loading from '@/components/Loading'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { APP_NAME } from '@/config'
import { useAuth } from '@/hooks/useAuth'
import { useResource } from '@/hooks/useResource'
import { formatBytes } from '@/lib/format'
import { ACCESS } from '@/lib/labels'
import { shareUrl } from '@/lib/paths'
import { treeSize } from '@/lib/tree'
import { cn } from '@/lib/utils'
import { getMyShares } from '@/services/storage'

function StatCard({ icon: Icon, label, value, children, to, 'data-testid': testId }) {
  const body = (
    <Card data-testid={testId} className="h-full transition-colors group-hover:bg-muted/40">
      <CardHeader>
        <CardDescription className="flex items-center gap-2">
          <Icon className="size-4 text-primary" /> {label}
        </CardDescription>
        <CardTitle className="text-2xl font-semibold tabular-nums">{value}</CardTitle>
        {to && (
          <CardAction>
            <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">{children}</CardContent>
    </Card>
  )
  return to ? (
    <Link to={to} className="group rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
      {body}
    </Link>
  ) : (
    body
  )
}

function SummarySkeleton() {
  return (
    <Loading className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index}>
          <CardHeader>
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-20" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-4 w-40 max-w-full" />
          </CardContent>
        </Card>
      ))}
    </Loading>
  )
}

function Summary({ shares }) {
  const writable = shares.filter((share) => share.access === 'write').length
  const readOnly = shares.length - writable
  const used = shares.reduce((sum, share) => sum + treeSize(share.contents), 0)

  return (
    <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard data-testid="shares-component" icon={FolderOpen} label="Twoje udziały" value={shares.length} to="/pliki">
        <p>{shares.length ? 'Przeglądaj pliki w udziałach' : 'Nie masz jeszcze dostępu do żadnego udziału'}</p>
      </StatCard>

      <StatCard data-testid="writable-component" icon={PenLine} label="Z prawem zapisu" value={writable}>
        <p>{readOnly ? `Tylko do odczytu: ${readOnly}` : 'Brak udziałów tylko do odczytu'}</p>
      </StatCard>

      <StatCard data-testid="storage-component" icon={HardDrive} label="Zajęte miejsce" value={formatBytes(used)}>
        <p>Łącznie we wszystkich Twoich udziałach</p>
      </StatCard>
    </section>
  )
}

export default function Overview() {
  const { user } = useAuth()
  const shares = useResource(getMyShares)

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight wrap-anywhere sm:text-3xl">Cześć, {user.username}!</h1>
      <p className="mt-1 text-muted-foreground">
        {APP_NAME} · {window.location.hostname}
      </p>

      {shares.loading && <SummarySkeleton />}
      {shares.data && <Summary shares={shares.data} />}

      <Card data-testid="fast-access-component" className="mt-8">
        <CardHeader>
          <CardTitle>Szybki dostęp</CardTitle>
          <CardDescription>Udziały, do których masz dostęp</CardDescription>
          {shares.data?.length > 6 && (
            <CardAction>
              <Button asChild variant="ghost" size="sm">
                <Link to="/pliki">Wszystkie udziały</Link>
              </Button>
            </CardAction>
          )}
        </CardHeader>
        <CardContent>
          {shares.loading && (
            <Loading className="-my-2 divide-y">
              {['w-32', 'w-44', 'w-24'].map((width) => (
                <div key={width} className="flex items-center gap-3 py-2.5 pointer-coarse:py-3">
                  <Skeleton className="size-4 shrink-0" />
                  <Skeleton className={cn('h-4', width)} />
                  <Skeleton className="ml-auto h-3 w-20" />
                </div>
              ))}
            </Loading>
          )}
          {shares.error && !shares.data && (
            <div className="space-y-3">
              <ErrorAlert error={shares.error} title="Nie udało się wczytać udziałów" />
              <Button variant="outline" size="sm" onClick={shares.reload}>
                Spróbuj ponownie
              </Button>
            </div>
          )}
          {shares.data?.length === 0 && (
            <p className="text-sm text-muted-foreground">Nie masz jeszcze dostępu do żadnego udziału — poproś administratora.</p>
          )}
          <ul className="-my-2 divide-y">
            {shares.data?.slice(0, 6).map((share) => (
              <li key={share.name}>
                <Link data-testid={`folder-${share.name}`} to={shareUrl(share.name)} className="flex items-center gap-3 py-2.5 hover:text-primary pointer-coarse:py-3">
                  <FolderOpen className="size-4 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1 truncate font-medium">{share.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{ACCESS[share.access]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </>
  )
}
