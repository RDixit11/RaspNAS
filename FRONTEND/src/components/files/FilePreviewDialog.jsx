import { Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import Loading from '@/components/Loading'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { fileKind } from '@/lib/files'
import { formatBytes } from '@/lib/format'
import { cn } from '@/lib/utils'
import { downloadFile } from '@/services/storage'

const MAX_TEXT_PREVIEW = 512 * 1024
const MAX_MEDIA_PREVIEW = 50 * 1024 * 1024

const SKELETON_LINES = ['w-3/4', 'w-full', 'w-5/6', 'w-2/3', 'w-11/12', 'w-1/2']

function TextPreview({ shareName, path }) {
  const [state, setState] = useState({ text: null, error: '' })

  useEffect(() => {
    let cancelled = false
    downloadFile(shareName, path)
      .then((blob) => blob.text())
      .then((text) => !cancelled && setState({ text, error: '' }))
      .catch((err) => !cancelled && setState({ text: null, error: err.message }))
    return () => {
      cancelled = true
    }
  }, [shareName, path])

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

function MediaPreview({ shareName, path, entry, kind }) {
  const [state, setState] = useState({ url: null, error: '' })

  useEffect(() => {
    let cancelled = false
    let url = null
    downloadFile(shareName, path)
      .then((blob) => {
        if (cancelled) return
        url = URL.createObjectURL(blob)
        setState({ url, error: '' })
      })
      .catch((err) => !cancelled && setState({ url: null, error: err.message }))
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [shareName, path])

  if (state.error) return <p className="text-sm text-destructive">{state.error}</p>
  if (!state.url) {
    return (
      <Loading className="h-48">
        <Skeleton className="size-full rounded-lg" />
      </Loading>
    )
  }
  if (kind === 'image') return <ImagePreview src={state.url} alt={entry.name} />
  if (kind === 'audio') return <audio src={state.url} controls className="w-full" />
  return <video src={state.url} controls className="max-h-[60vh] w-full rounded-lg" />
}

function PreviewBody({ shareName, path, entry }) {
  const kind = fileKind(entry.name)

  if (['image', 'audio', 'video'].includes(kind) && entry.size <= MAX_MEDIA_PREVIEW) {
    return <MediaPreview key={path} shareName={shareName} path={path} entry={entry} kind={kind} />
  }
  if ((kind === 'text' || kind === 'sheet') && entry.size <= MAX_TEXT_PREVIEW) {
    return <TextPreview key={path} shareName={shareName} path={path} />
  }
  return (
    <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
      Podgląd niedostępny dla tego pliku — pobierz go, aby otworzyć.
    </p>
  )
}

export default function FilePreviewDialog({ shareName, path, entry, onDownload, onClose }) {
  return (
    <Dialog open={Boolean(entry)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        {entry && (
          <>
            <DialogHeader>
              <DialogTitle className="truncate pr-8">{entry.name}</DialogTitle>
              <DialogDescription>{formatBytes(entry.size)}</DialogDescription>
            </DialogHeader>
            <PreviewBody shareName={shareName} path={path} entry={entry} />
            <DialogFooter>
              <Button onClick={onDownload}>
                <Download /> Pobierz
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
