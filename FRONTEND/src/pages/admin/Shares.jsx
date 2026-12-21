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
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useResource } from '@/hooks/useResource'
import { shareUrl, smbPath } from '@/lib/paths'
import { configFromPermissions, describeToken, parseList } from '@/lib/samba'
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

function accessSummary(share) {
  const tokens = parseList(share.validUsers)
  return tokens.length ? `dostęp: ${tokens.map(describeToken).join(', ')}` : 'dostęp: wszyscy użytkownicy'
}

export default function Shares() {
  const shares = useResource(listShares)
  const [error, setError] = useState(null)

  const after = async (action) => {
    await action()
    shares.reload()
  }

  const remove = async (share) => {
    setError(null)
    try {
      await after(() => deleteShare(share.name))
    } catch (err) {
      setError(err)
    }
  }

  return (
    <>
      <PageHeader testId="shares-header" title="Udziały" description="Foldery serwera udostępnione przez Sambę, z uprawnieniami grup i użytkowników.">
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
        {shares.data?.map((share) => (
          <Card key={share.name} data-testid={`share-card-${share.name}`}>
            <CardHeader>
              <CardTitle className="flex min-w-0 flex-wrap items-center gap-2">
                <FolderOpen className="size-4 shrink-0 text-primary" />
                <Link
                  data-testid={`share-link-${share.name}`}
                  to={shareUrl(share.name)}
                  className="-my-1 min-w-0 truncate py-1 hover:underline pointer-coarse:-my-2 pointer-coarse:py-2"
                >
                  {share.name}
                </Link>
              </CardTitle>
              <CardDescription data-testid={`share-description-${share.name}`} className="wrap-anywhere">
                {share.config.comment || 'Bez opisu'} · {accessSummary(share)}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SharePaths share={{ smbPath: smbPath(share.name) }} />
            </CardContent>
            <CardFooter className="flex-wrap gap-2">
              <PermissionsDialog share={share} onSave={(permissions) => after(() => updateShare(share.name, configFromPermissions(permissions)))} />
              <ShareFormDialog
                share={share}
                trigger={
                  <Button data-testid={`share-edit-${share.name}`} variant="outline" size="sm">
                    <Pencil /> Edytuj
                  </Button>
                }
                onSave={(form) => after(() => updateShare(share.name, { comment: form.description.trim() }))}
              />
              <ConfirmDialog
                trigger={
                  <Button data-testid={`share-delete-${share.name}`} variant="ghost" size="sm" className="ml-auto text-destructive">
                    <Trash2 /> Usuń
                  </Button>
                }
                title={`Usunąć udział ${share.name}?`}
                description={`Katalog ${share.config.path ?? ''} zostanie trwale usunięty razem ze wszystkimi plikami.`}
                confirmTestId={`share-delete-confirm-${share.name}`}
                onConfirm={() => remove(share)}
              />
            </CardFooter>
          </Card>
        ))}
      </div>
    </>
  )
}
