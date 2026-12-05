import { Plus, Trash2, UserRound, UsersRound } from 'lucide-react'
import { useId, useState } from 'react'
import ConfirmDialog from '@/components/ConfirmDialog'
import ErrorAlert from '@/components/ErrorAlert'
import FormError from '@/components/FormError'
import Loading from '@/components/Loading'
import PageHeader from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useResource } from '@/hooks/useResource'
import { GROUP_PREFIX, groupLabel } from '@/lib/samba'
import { cn } from '@/lib/utils'
import { changeMembers, createGroup, deleteGroup, listGroups } from '@/services/groups'
import { listUsers } from '@/services/users'

const SKELETON_NAMES = ['w-20', 'w-28', 'w-16']

function GroupFormDialog({ onSave }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleOpenChange = (value) => {
    setOpen(value)
    if (value) {
      setName('')
      setError('')
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      await onSave(name.trim())
      setOpen(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button data-testid="group-create">
          <Plus /> Nowa grupa
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
          <DialogHeader>
            <DialogTitle data-testid="group-form-title">Nowa grupa</DialogTitle>
            <DialogDescription>Dostęp do udziałów nadasz grupie w sekcji Udziały → Uprawnienia.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor={`${id}-name`}>Nazwa</Label>
            <Input
              data-testid="group-form-name"
              id={`${id}-name`}
              autoComplete="off"
              value={name}
              onChange={(e) => setName(e.target.value)}
              pattern="[a-z0-9_\-]{1,22}"
              title="Małe litery, cyfry, _ i -"
              required
              autoFocus
            />
            <p className="text-xs text-muted-foreground">
              Małe litery bez polskich znaków, cyfry, „_” i „-”, do 22 znaków. W systemie dostanie przedrostek {GROUP_PREFIX}.
            </p>
          </div>
          <FormError>{error}</FormError>
          <DialogFooter>
            <Button data-testid="group-form-submit" type="submit" disabled={saving || !name.trim()}>
              {saving ? 'Tworzenie…' : 'Utwórz grupę'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function MembersDialog({ group, onSave }) {
  const [open, setOpen] = useState(false)
  const [users, setUsers] = useState(null)
  const [selected, setSelected] = useState(() => new Set())
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleOpenChange = async (value) => {
    setOpen(value)
    if (!value) return
    setError('')
    setSelected(new Set(group.users))
    try {
      setUsers(await listUsers())
    } catch (err) {
      setError(err.message)
    }
  }

  const toggle = (username, checked) =>
    setSelected((previous) => {
      const next = new Set(previous)
      if (checked) next.add(username)
      else next.delete(username)
      return next
    })

  const handleSave = async () => {
    const addUsers = [...selected].filter((name) => !group.users.includes(name))
    const removeUsers = group.users.filter((name) => !selected.has(name))
    if (!addUsers.length && !removeUsers.length) return setOpen(false)
    setError('')
    setSaving(true)
    try {
      await onSave(addUsers, removeUsers)
      setOpen(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button data-testid={`group-members-${group.name}`} variant="outline" size="sm">
          <UserRound /> Członkowie
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle data-testid="members-dialog-title">Członkowie: {groupLabel(group.name)}</DialogTitle>
          <DialogDescription>Zaznacz użytkowników, którzy mają należeć do tej grupy.</DialogDescription>
        </DialogHeader>
        {!users && !error && (
          <Loading className="divide-y rounded-lg border">
            {SKELETON_NAMES.map((width) => (
              <div key={width} className="flex items-center gap-3 px-3 py-2.5">
                <Skeleton className="size-4 shrink-0" />
                <Skeleton className={cn('h-4', width)} />
              </div>
            ))}
          </Loading>
        )}
        {users?.length === 0 && (
          <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">Nie ma jeszcze użytkowników.</p>
        )}
        {users?.length > 0 && (
          <ul data-testid="members-users" className="max-h-80 divide-y overflow-y-auto rounded-lg border">
            {users.map((user) => (
              <li key={user.id}>
                <Label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 font-normal pointer-coarse:py-3">
                  <Checkbox
                    data-testid={`members-checkbox-${user.username}`}
                    checked={selected.has(user.username)}
                    onCheckedChange={(checked) => toggle(user.username, checked === true)}
                  />
                  <span className="min-w-0 flex-1 truncate">{user.username}</span>
                </Label>
              </li>
            ))}
          </ul>
        )}
        <FormError>{error}</FormError>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Anuluj
          </Button>
          <Button data-testid="members-submit" onClick={handleSave} disabled={saving || !users}>
            {saving ? 'Zapisywanie…' : 'Zapisz członków'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function GroupCardSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-4 w-24" />
      </CardHeader>
      <CardContent className="flex gap-1.5">
        <Skeleton className="h-5 w-14 rounded-full" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </CardContent>
      <CardFooter className="gap-2">
        <Skeleton className="h-7 w-28 bg-foreground/10 pointer-coarse:h-9" />
      </CardFooter>
    </Card>
  )
}

export default function Groups() {
  const groups = useResource(listGroups)
  const [error, setError] = useState(null)

  const after = async (action) => {
    await action()
    groups.reload()
  }

  const remove = async (group) => {
    setError(null)
    try {
      await after(() => deleteGroup(group.name))
    } catch (err) {
      setError(err)
    }
  }

  return (
    <>
      <PageHeader testId="groups-header" title="Grupy" description="Grupy użytkowników Samby. Dostęp do udziału możesz nadać całej grupie naraz.">
        <GroupFormDialog onSave={(name) => after(() => createGroup(name))} />
      </PageHeader>

      <ErrorAlert testId="groups-error" error={error ?? groups.error} onClose={error ? () => setError(null) : undefined} className="mb-6" />
      {groups.loading && (
        <Loading data-testid="groups-loading" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {Array.from({ length: 2 }, (_, index) => (
            <GroupCardSkeleton key={index} />
          ))}
        </Loading>
      )}
      {groups.data?.length === 0 && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <UsersRound />
            </EmptyMedia>
            <EmptyTitle>Nie ma jeszcze grup</EmptyTitle>
            <EmptyDescription>Utwórz grupę, aby nadawać dostęp do udziałów kilku osobom naraz.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {groups.data?.map((group) => (
          <Card key={group.name} data-testid={`group-card-${group.name}`}>
            <CardHeader>
              <CardTitle className="flex min-w-0 items-center gap-2">
                <UsersRound className="size-4 shrink-0 text-primary" />
                <span className="truncate">{groupLabel(group.name)}</span>
              </CardTitle>
              <CardDescription>W systemie: {group.name}</CardDescription>
            </CardHeader>
            <CardContent>
              {group.users.length ? (
                <ul aria-label="Członkowie" className="flex flex-wrap gap-1.5">
                  {group.users.map((username) => (
                    <li key={username}>
                      <Badge variant="secondary">{username}</Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">Brak członków</p>
              )}
            </CardContent>
            <CardFooter className="flex-wrap gap-2">
              <MembersDialog group={group} onSave={(addUsers, removeUsers) => after(() => changeMembers(group.name, addUsers, removeUsers))} />
              <ConfirmDialog
                trigger={
                  <Button data-testid={`group-delete-${group.name}`} variant="ghost" size="sm" className="ml-auto text-destructive">
                    <Trash2 /> Usuń
                  </Button>
                }
                title={`Usunąć grupę ${groupLabel(group.name)}?`}
                description="Konta członków zostają. Jeśli grupa ma dostęp do udziałów, najpierw usuń ją z ich uprawnień."
                confirmTestId={`group-delete-confirm-${group.name}`}
                onConfirm={() => remove(group)}
              />
            </CardFooter>
          </Card>
        ))}
      </div>
    </>
  )
}
