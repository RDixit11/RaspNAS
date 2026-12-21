import { ShieldCheck, UserRound, UsersRound } from 'lucide-react'
import { useState } from 'react'
import FormError from '@/components/FormError'
import Loading from '@/components/Loading'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { groupLabel, permissionsFromShare } from '@/lib/samba'
import { cn } from '@/lib/utils'
import { listGroups } from '@/services/groups'
import { listUsers } from '@/services/users'

const NONE = 'none'
const SKELETON_NAMES = ['w-20', 'w-28', 'w-16']
const OPTIONS = [
  { value: NONE, label: 'Brak dostępu' },
  { value: 'read', label: 'Tylko odczyt' },
  { value: 'write', label: 'Odczyt i zapis' },
]

function buildSubjects(groups, users, permissions) {
  const subjects = [
    ...groups.map((group) => ({ token: `@${group.name}`, label: groupLabel(group.name), group: true })),
    ...users.map((user) => ({ token: user.username, label: user.username, group: false })),
  ]
  const known = new Set(subjects.map((subject) => subject.token))
  const unknown = Object.keys(permissions)
    .filter((token) => !known.has(token))
    .map((token) => ({ token, label: token.startsWith('@') ? groupLabel(token.slice(1)) : token, group: token.startsWith('@'), missing: true }))
  return [...subjects, ...unknown]
}

export default function PermissionsDialog({ share, onSave }) {
  const [open, setOpen] = useState(false)
  const [subjects, setSubjects] = useState(null)
  const [permissions, setPermissions] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleOpenChange = async (value) => {
    setOpen(value)
    if (!value) return
    setError('')
    const initial = permissionsFromShare(share)
    setPermissions(initial)
    try {
      const [groups, users] = await Promise.all([listGroups(), listUsers()])
      setSubjects(buildSubjects(groups, users, initial))
    } catch (err) {
      setError(err.message)
    }
  }

  const change = (token, value) =>
    setPermissions((previous) => {
      const next = { ...previous }
      if (value === NONE) delete next[token]
      else next[token] = value
      return next
    })

  const handleSave = async () => {
    setError('')
    setSaving(true)
    try {
      await onSave(permissions)
      setOpen(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const empty = Object.keys(permissions).length === 0

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button data-testid={`share-permissions-${share.name}`} variant="outline" size="sm">
          <ShieldCheck /> Uprawnienia
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle data-testid="permissions-dialog-title">Uprawnienia: {share.name}</DialogTitle>
          <DialogDescription>Uprawnienia grupy obejmują wszystkich jej członków. Kto nie ma dostępu, nie widzi udziału.</DialogDescription>
        </DialogHeader>
        {!subjects && !error && (
          <Loading className="divide-y rounded-lg border">
            {SKELETON_NAMES.map((width) => (
              <div key={width} className="flex items-center gap-3 px-3 py-2">
                <Skeleton className="size-4 shrink-0 rounded-full" />
                <Skeleton className={cn('h-4', width)} />
                <Skeleton className="ml-auto h-7 w-40 shrink-0 pointer-coarse:h-9" />
              </div>
            ))}
          </Loading>
        )}
        {subjects?.length === 0 && (
          <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">Nie ma jeszcze grup ani użytkowników.</p>
        )}
        {subjects?.length > 0 && (
          <ul data-testid="permissions-subjects" className="max-h-80 divide-y overflow-y-auto rounded-lg border">
            {subjects.map((subject) => {
              const Icon = subject.group ? UsersRound : UserRound
              return (
                <li key={subject.token} className="flex items-center gap-3 px-3 py-2">
                  <Icon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {subject.label}
                    {subject.group && <span className="font-normal text-muted-foreground"> (grupa)</span>}
                    {subject.missing && <span className="font-normal text-destructive"> (nie istnieje)</span>}
                  </span>
                  <Select value={permissions[subject.token] ?? NONE} onValueChange={(value) => change(subject.token, value)}>
                    <SelectTrigger data-testid={`permissions-select-${subject.token}`} size="sm" aria-label={`Dostęp ${subject.label}`} className="w-40 shrink-0">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper" align="end">
                      {OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </li>
              )
            })}
          </ul>
        )}
        {subjects && empty && <p className="text-sm text-muted-foreground">Wybierz co najmniej jedną grupę lub osobę.</p>}
        <FormError>{error}</FormError>
        <DialogFooter>
          <Button data-testid="permissions-cancel" type="button" variant="outline" onClick={() => setOpen(false)}>
            Anuluj
          </Button>
          <Button data-testid="permissions-submit" onClick={handleSave} disabled={saving || !subjects || empty}>
            {saving ? 'Zapisywanie…' : 'Zapisz uprawnienia'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
