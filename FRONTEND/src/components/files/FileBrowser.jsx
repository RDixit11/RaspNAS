import { ChevronRight, Download, Folder, FolderOpen, FolderX, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ErrorAlert from '@/components/ErrorAlert'
import FilePreviewDialog from '@/components/files/FilePreviewDialog'
import NewFolderDialog from '@/components/files/NewFolderDialog'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { fileIcon, joinPath, saveBlob } from '@/lib/files'
import { formatBytes } from '@/lib/format'
import { plural } from '@/lib/plural'
import { listFolder } from '@/lib/tree'
import { cn } from '@/lib/utils'
import { downloadFile, makeDir, uploadFile } from '@/services/storage'

const FILE_FORMS = ['plik', 'pliki', 'plików']

const SKELETON_NAMES = ['w-40', 'w-56', 'w-32', 'w-48', 'w-36']

function normalizePath(value) {
  const parts = (value ?? '').split('/').filter(Boolean)
  return parts.length ? `/${parts.join('/')}` : '/'
}

function Breadcrumbs({ rootName, path, onOpen }) {
  const parts = path.split('/').filter(Boolean)

  return (
    <nav aria-label="Ścieżka" className="flex min-w-0 flex-wrap items-center gap-1 text-sm">
      <button
        type="button"
        onClick={() => onOpen('/')}
        className="flex max-w-full min-w-0 items-center gap-1.5 rounded-md px-1.5 py-0.5 font-medium hover:bg-muted pointer-coarse:py-2"
      >
        <FolderOpen className="size-4 shrink-0 text-primary" />
        <span className="truncate">{rootName}</span>
      </button>
      {parts.map((part, index) => {
        const target = `/${parts.slice(0, index + 1).join('/')}`
        const isLast = index === parts.length - 1
        return (
          <span key={target} className="flex min-w-0 items-center gap-1">
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            <button
              type="button"
              onClick={() => onOpen(target)}
              disabled={isLast}
              className="truncate rounded-md px-1.5 py-0.5 hover:bg-muted disabled:font-medium disabled:hover:bg-transparent pointer-coarse:py-2"
            >
              {part}
            </button>
          </span>
        )
      })}
    </nav>
  )
}

// Postęp wysyłania — przy dużych plikach widać, że system pracuje (nie odłączaj zasilania!)
function UploadProgress({ upload }) {
  const percent = upload.total ? Math.round((upload.loaded / upload.total) * 100) : 0
  const finishing = upload.total > 0 && upload.loaded >= upload.total
  return (
    <div role="status" className="space-y-2 rounded-lg border bg-muted/40 p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="flex items-center gap-2 font-medium">
          <Spinner className="size-4" />
          {finishing ? 'Zapisywanie na serwerze…' : `Wysyłanie: ${plural(upload.count, FILE_FORMS)}`}
        </span>
        <span className="text-muted-foreground tabular-nums">
          {formatBytes(upload.loaded)} z {formatBytes(upload.total)} · {percent}%
        </span>
      </div>
      <Progress value={percent} aria-label="Postęp wysyłania" />
    </div>
  )
}

function FileTableHead() {
  return (
    <thead className="text-left text-xs text-muted-foreground">
      <tr className="border-b">
        <th className="w-full py-2 pr-2 font-medium">Nazwa</th>
        <th className="hidden px-2 py-2 font-medium sm:table-cell">Rozmiar</th>
        <th className="w-px py-2">
          <span className="sr-only">Akcje</span>
        </th>
      </tr>
    </thead>
  )
}

function FileRowsSkeleton() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <FileTableHead />
        <tbody className="divide-y">
          {SKELETON_NAMES.map((width) => (
            <tr key={width}>
              <td className="w-full max-w-0 py-1.5 pr-2">
                <div className="flex items-center gap-2.5 py-1 pointer-coarse:py-2">
                  <Skeleton className="size-4 shrink-0" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <Skeleton className={cn('h-4 max-w-full', width)} />
                    <Skeleton className="h-3 w-24 sm:hidden" />
                  </div>
                </div>
              </td>
              <td className="hidden px-2 sm:table-cell">
                <Skeleton className="h-4 w-14" />
              </td>
              <td className="py-1.5">
                <Skeleton className="size-7 pointer-coarse:size-9" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function FileBrowserSkeleton() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pliki</CardTitle>
        <Skeleton className="h-4 w-72 max-w-full" />
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="rounded-lg border bg-muted/40 px-2 py-1">
          <div className="flex h-6 items-center gap-1.5 px-1.5 pointer-coarse:h-9">
            <Skeleton className="size-4 bg-foreground/10" />
            <Skeleton className="h-4 w-28 bg-foreground/10" />
          </div>
        </div>
        <FileRowsSkeleton />
      </CardContent>
    </Card>
  )
}

export default function FileBrowser({ share, readOnly, onChanged }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const path = normalizePath(searchParams.get('path'))
  // ApiError (message + status) — pokazywany jako alert, np. „Brak miejsca” przy pełnej puli
  const [error, setError] = useState(null)
  const [upload, setUpload] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [preview, setPreview] = useState(null)
  const [downloading, setDownloading] = useState(null)
  const inputRef = useRef(null)

  const entries = listFolder(share.contents, path)

  const refresh = () => onChanged?.()

  const openPath = (target) => {
    setError(null)
    setSearchParams(target === '/' ? {} : { path: target })
  }

  const send = async (files) => {
    if (!files.length || readOnly) return
    setError(null)
    const taken = files.filter((file) => entries?.some((entry) => entry.name === file.name))
    if (taken.length) {
      setError(new Error(`Pliki o tych nazwach już tu są: ${taken.map((file) => file.name).join(', ')}.`))
      return
    }
    const total = files.reduce((sum, file) => sum + file.size, 0)
    let sent = 0
    setUpload({ count: files.length, loaded: 0, total })
    try {
      for (const file of files) {
        await uploadFile(share.name, joinPath(path, file.name), file, (loaded) =>
          setUpload({ count: files.length, loaded: sent + Math.min(loaded, file.size), total }),
        )
        sent += file.size
      }
    } catch (err) {
      setError(err)
    } finally {
      setUpload(null)
      if (sent) refresh()
    }
  }

  const createFolder = async (value) => {
    const name = value.trim()
    if (name.includes('/')) throw new Error('Nazwa folderu nie może zawierać znaku „/”.')
    if (name === '.' || name === '..') throw new Error('Wybierz inną nazwę folderu.')
    if (entries?.some((entry) => entry.name === name)) throw new Error('W tym folderze jest już coś o tej nazwie.')
    await makeDir(share.name, joinPath(path, name))
    refresh()
  }

  const download = async (name) => {
    setError(null)
    setDownloading(name)
    try {
      saveBlob(await downloadFile(share.name, joinPath(path, name)), name)
    } catch (err) {
      setError(err)
    } finally {
      setDownloading(null)
    }
  }

  const dropHandlers = readOnly
    ? {}
    : {
        onDragOver: (event) => {
          if (!event.dataTransfer.types.includes('Files')) return
          event.preventDefault()
          setDragging(true)
        },
        onDragLeave: (event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false)
        },
        onDrop: (event) => {
          event.preventDefault()
          setDragging(false)
          send([...event.dataTransfer.files])
        },
      }

  return (
    <Card {...dropHandlers} className={cn('relative', dragging && 'ring-2 ring-primary')}>
      <CardHeader>
        <CardTitle className="col-start-1">Pliki</CardTitle>
        <CardDescription className="col-start-1">
          {readOnly ? (
            'Masz prawo tylko do odczytu tego udziału.'
          ) : (
            <>
              Wysyłaj pliki i twórz foldery w tym udziale.
              <span className="pointer-coarse:hidden"> Pliki z komputera możesz przeciągnąć tutaj.</span>
            </>
          )}
        </CardDescription>
        {!readOnly && (
          <CardAction className="col-start-1 row-span-1 row-start-3 mt-2 flex flex-wrap gap-2 justify-self-start sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:mt-0 sm:justify-self-end">
            <NewFolderDialog onCreate={createFolder} />
            <Button data-testid="files-upload" size="sm" onClick={() => inputRef.current?.click()} disabled={Boolean(upload)}>
              <Upload /> Wyślij
            </Button>
            <input
              ref={inputRef}
              data-testid="files-upload-input"
              type="file"
              multiple
              hidden
              onChange={(event) => {
                send([...event.target.files])
                event.target.value = ''
              }}
            />
          </CardAction>
        )}
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="rounded-lg border bg-muted/40 px-2 py-1">
          <Breadcrumbs rootName={share.name} path={path} onOpen={openPath} />
        </div>
        {upload && <UploadProgress upload={upload} />}
        <ErrorAlert error={error} onClose={() => setError(null)} />

        {entries === null ? (
          <div className="grid place-items-center gap-2 rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
            <FolderX className="size-6" />
            Ten folder nie istnieje albo został usunięty.
            <Button variant="outline" size="sm" onClick={() => openPath('/')}>
              Wróć do głównego folderu
            </Button>
          </div>
        ) : entries.length === 0 ? (
          <div className="grid place-items-center gap-2 rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
            <Folder className="size-6" />
            {readOnly ? (
              'Ten folder jest pusty.'
            ) : (
              <span>
                Ten folder jest pusty — wyślij pliki<span className="pointer-coarse:hidden"> albo przeciągnij je tutaj</span>.
              </span>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <FileTableHead />
              <tbody className="divide-y">
                {entries.map((entry) => {
                  const entryPath = joinPath(path, entry.name)
                  const Icon = entry.type === 'dir' ? Folder : fileIcon(entry.name)
                  return (
                    <tr key={entry.name}>
                      <td className="w-full max-w-0 py-1.5 pr-2">
                        <button
                          type="button"
                          onClick={() => (entry.type === 'dir' ? openPath(entryPath) : setPreview(entry))}
                          className="flex w-full min-w-0 items-center gap-2.5 rounded-md py-1 text-left hover:text-primary pointer-coarse:py-2"
                        >
                          <Icon className={cn('size-4 shrink-0', entry.type === 'dir' ? 'text-primary' : 'text-muted-foreground')} />
                          <span className="min-w-0">
                            <span className="block truncate">{entry.name}</span>
                            {entry.type === 'file' && (
                              <span className="block truncate text-xs text-muted-foreground sm:hidden">{formatBytes(entry.size)}</span>
                            )}
                          </span>
                        </button>
                      </td>
                      <td className="hidden px-2 whitespace-nowrap text-muted-foreground sm:table-cell">
                        {entry.type === 'dir' ? '—' : formatBytes(entry.size)}
                      </td>
                      <td className="py-1.5">
                        <div className="flex justify-end gap-0.5">
                          {entry.type === 'file' && (
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Pobierz ${entry.name}`}
                              data-testid={`files-download-${entry.name}`}
                              disabled={downloading === entry.name}
                              onClick={() => download(entry.name)}
                            >
                              {downloading === entry.name ? <Spinner /> : <Download />}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      <FilePreviewDialog
        shareName={share.name}
        path={preview ? joinPath(path, preview.name) : ''}
        entry={preview}
        onDownload={() => download(preview.name)}
        onClose={() => setPreview(null)}
      />
    </Card>
  )
}
