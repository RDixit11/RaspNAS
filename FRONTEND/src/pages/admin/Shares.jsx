import { FolderOpen, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import ConfirmDialog from '@/components/ConfirmDialog'
import ErrorAlert from '@/components/ErrorAlert'
import Loading from '@/components/Loading'
import PageHeader from '@/components/PageHeader'
import PermissionsDialog from '@/components/shares/PermissionsDialog'
import ShareFormDialog from '@/components/shares/ShareFormDialog'
import SharePaths, { SharePathsSkeleton } from '@/components/SharePaths'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useCluster } from '@/hooks/useCluster'
import { useResource } from '@/hooks/useResource'
import { formatBytes } from '@/lib/format'
import { plural } from '@/lib/plural'
import { createShare, deleteShare, listShares, updateShare } from '@/services/shares'

function ShareCardSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </CardHeader>
      <CardContent>
        <SharePathsSkeleton />
      </CardContent>
      <CardFooter className="gap-2">
        <Skeleton className="h-7 w-28 bg-foreground/10 pointer-coarse:h-9" />
        <Skeleton className="h-7 w-20 bg-foreground/10 pointer-coarse:h-9" />
      </CardFooter>
    </Card>
  )
}

export default function Shares() {
  const cluster = useCluster()
  const shares = useResource(listShares)
  const [error, setError] = useState(null)

  const after = async (action) => {
    await action()
    shares.reload()
    cluster.reload()
  }

  const remove = async (share) => {
    setError(null)
    try {
      await after(() => deleteShare(share.id))
    } catch (err) {
      setError(err)
    }
  }

  return (
    <>
      <PageHeader testId="shares-header" title="Udziały" description="Główne foldery systemu plików z uprawnieniami użytkowników.">
        <ShareFormDialog
          trigger={
            <Button data-testid="share-create">
              <Plus /> Nowy udział
            </Button>
          }
          onSave={(form) => after(() => createShare(form))}
        />
      </PageHeader>

      <ErrorAlert testId="shares-error" error={error ?? shares.error} onClose={error ? () => setError(null) : undefined} className="mb-6" />
      {shares.loading && (
        <Loading data-testid="shares-loading" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }, (_, index) => (
            <ShareCardSkeleton key={index} />
          ))}
        </Loading>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {shares.data?.map((share) => {
          const granted = Object.keys(share.permissions ?? {}).length
          return (
            <Card key={share.id} data-testid={`share-card-${share.id}`}>
              <CardHeader>
                <CardTitle className="flex min-w-0 flex-wrap items-center gap-2">
                  <FolderOpen className="size-4 shrink-0 text-primary" />
                  <Link
                    data-testid={`share-link-${share.id}`}
                    to={`/pliki/${share.id}`}
                    className="-my-1 min-w-0 truncate py-1 hover:underline pointer-coarse:-my-2 pointer-coarse:py-2"
                  >
                    {share.name}
                  </Link>
                  {share.smb && <Badge data-testid={`share-smb-${share.id}`} variant="outline">SMB</Badge>}
                  {share.nfs && <Badge data-testid={`share-nfs-${share.id}`} variant="outline">NFS</Badge>}
                </CardTitle>
                <CardDescription data-testid={`share-description-${share.id}`}>
                  {share.description || 'Bez opisu'} · {formatBytes(share.usedBytes)} ·{' '}
                  {granted ? `dostęp: ${plural(granted, ['użytkownik', 'użytkowników', 'użytkowników'])}` : 'tylko administratorzy'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SharePaths share={share} />
              </CardContent>
              <CardFooter className="flex-wrap gap-2">
                <PermissionsDialog share={share} onSave={(permissions) => after(() => updateShare(share.id, { permissions }))} />
                <ShareFormDialog
                  share={share}
                  trigger={
                    <Button data-testid={`share-edit-${share.id}`} variant="outline" size="sm">
                      <Pencil /> Edytuj
                    </Button>
                  }
                  onSave={(form) => after(() => updateShare(share.id, form))}
                />
                <ConfirmDialog
                  trigger={
                    <Button data-testid={`share-delete-${share.id}`} variant="ghost" size="sm" className="ml-auto text-destructive">
                      <Trash2 /> Usuń
                    </Button>
                  }
                  title={`Usunąć udział ${share.name}?`}
                  description={`Wszystkie pliki udziału (${formatBytes(share.usedBytes)}) zostaną trwale usunięte ze wszystkich węzłów.`}
                  confirmTestId={`share-delete-confirm-${share.id}`}
                  onConfirm={() => remove(share)}
                />
              </CardFooter>
            </Card>
          )
        })}
      </div>
    </>
  )
}
