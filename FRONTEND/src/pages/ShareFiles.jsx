import { ArrowLeft, FolderX } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import FileBrowser, { FileBrowserSkeleton } from '@/components/files/FileBrowser'
import Loading from '@/components/Loading'
import SharePaths, { SharePathsSkeleton } from '@/components/SharePaths'
import StatusBadge from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { useResource } from '@/hooks/useResource'
import { formatBytes } from '@/lib/format'
import { ACCESS } from '@/lib/labels'
import { smbPath } from '@/lib/paths'
import { treeSize } from '@/lib/tree'
import { getMyShares } from '@/services/storage'

function BackLink() {
  return (
    <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
      <Link to="/pliki">
        <ArrowLeft /> Wszystkie udziały
      </Link>
    </Button>
  )
}

function ShareSkeleton() {
  return (
    <Loading>
      <div className="mb-6 flex items-center gap-3">
        <Skeleton className="h-8 w-48 max-w-full" />
        <Skeleton className="h-5 w-24 shrink-0 rounded-full" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <FileBrowserSkeleton />
        </div>
        <Card className="self-start">
          <CardHeader>
            <CardTitle>Podłączenie w systemie</CardTitle>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </CardHeader>
          <CardContent>
            <SharePathsSkeleton />
          </CardContent>
        </Card>
      </div>
    </Loading>
  )
}

export default function ShareFiles() {
  const { shareName } = useParams()
  const shares = useResource(getMyShares)
  const share = shares.data?.find((item) => item.name === shareName)

  if (shares.loading) {
    return (
      <>
        <BackLink />
        <ShareSkeleton />
      </>
    )
  }
  if (!share) {
    return (
      <>
        <BackLink />
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderX />
            </EmptyMedia>
            <EmptyTitle>Nie znaleziono udziału</EmptyTitle>
            <EmptyDescription>Udział nie istnieje albo nie masz do niego dostępu.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </>
    )
  }

  return (
    <>
      <BackLink />
      <div className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="min-w-0 text-2xl font-bold tracking-tight wrap-anywhere">{share.name}</h1>
        <StatusBadge tone={share.access === 'write' ? 'ok' : 'info'}>{ACCESS[share.access]}</StatusBadge>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <FileBrowser share={share} readOnly={share.access !== 'write'} onChanged={shares.reload} />
        </div>
        <Card className="self-start">
          <CardHeader>
            <CardTitle>Podłączenie w systemie</CardTitle>
            <CardDescription>
              Udział możesz dodać jako dysk sieciowy — zajmuje teraz {formatBytes(treeSize(share.contents))}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SharePaths share={{ smbPath: smbPath(share.name) }} />
          </CardContent>
        </Card>
      </div>
    </>
  )
}
