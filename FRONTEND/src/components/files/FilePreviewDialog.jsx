import { Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import Loading from '@/components/Loading'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { fileKind } from '@/lib/files'
import { formatBytes, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { fetchFileText, fileUrl } from '@/services/files'

const MAX_TEXT_PREVIEW = 512 * 1024

const SKELETON_LINES = ['w-3/4', 'w-full', 'w-5/6', 'w-2/3', 'w-11/12', 'w-1/2']

function TextPreview({ shareId, path }) {
  const [state, setState] = useState({ text: null, error: '' })

  useEffect(() => {
    let cancelled = false
    fetchFileText(shareId, path)
      .then((text) => !cancelled && setState({ text, error: '' }))
      .catch((err) => !cancelled && setState({ text: null, error: err.message }))
    return () => {
      cancelled = true
    }
  }, [shareId, path])

  if (state.error) return <p className="text-sm text-destructive">{state.error}</p>
  if (state.text === null) {
    return (
      <Loading className="space-y-2.5 rounded-lg bg-muted p-4">
        {SKELETON_LINES.map((width) => (
          <Skeleton key={width} className={cn('h-3 bg-foreground/10', width)} />
        ))}
      </Loading>
    )
  }
  return (
    <pre className="max-h-[60vh] overflow-auto rounded-lg bg-muted p-4 font-mono text-xs whitespace-pre-wrap">
      {state.text || '(pusty plik)'}
    </pre>
  )
}

function ImagePreview({ src, alt }) {
  const [status, setStatus] = useState('loading')

  if (status === 'error') return <p className="text-sm text-destructive">Nie udało się wczytać pliku.</p>
  return (
    <div className="relative flex h-[min(60vh,32rem)] min-h-48 items-center justify-center">
      {status === 'loading' && (
        <Loading className="absolute inset-0">
          <Skeleton className="size-full rounded-lg" />
        </Loading>
      )}
      <img
        src={src}
        alt={alt}
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('error')}
        className={cn('max-h-full max-w-full rounded-lg object-contain', status === 'loading' && 'invisible')}
      />
    </div>
  )
}

function PreviewBody({ shareId, path, entry }) {
  const kind = fileKind(entry.name)
  const src = fileUrl(shareId, path)

  if (kind === 'image') return <ImagePreview key={path} src={src} alt={entry.name} />
  if (kind === 'audio') return <audio src={src} controls className="w-full" />
  if (kind === 'video') return <video src={src} controls className="max-h-[60vh] w-full rounded-lg" />
  if ((kind === 'text' || kind === 'sheet') && entry.size <= MAX_TEXT_PREVIEW) {
    return <TextPreview key={path} shareId={shareId} path={path} />
  }
  return (
    <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
      Podgląd niedostępny dla tego pliku — pobierz go, aby otworzyć.
    </p>
  )
}

export default function FilePreviewDialog({ shareId, path, entry, nodeName, onClose }) {
  return (
    <Dialog open={Boolean(entry)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        {entry && (
          <>
            <DialogHeader>
              <DialogTitle className="truncate pr-8">{entry.name}</DialogTitle>
              <DialogDescription>
                {formatBytes(entry.size)} · {formatDate(entry.modifiedAt)} · węzeł {nodeName}
              </DialogDescription>
            </DialogHeader>
            <PreviewBody shareId={shareId} path={path} entry={entry} />
            <DialogFooter>
              <Button asChild>
                <a href={fileUrl(shareId, path, { download: true })} download={entry.name}>
                  <Download /> Pobierz
                </a>
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
