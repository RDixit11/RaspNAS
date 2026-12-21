import { useId, useState } from 'react'
import FormError from '@/components/FormError'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const EMPTY = { name: '', directory: '', description: '' }

// Tworzenie albo edycja udziału — `share` podany = edycja
export default function ShareFormDialog({ share, trigger, onSave }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (field) => (value) => setForm((previous) => ({ ...previous, [field]: value }))

  const handleOpenChange = (value) => {
    setOpen(value)
    if (value) {
      setForm(share ? { name: share.name, directory: '', description: share.config.comment ?? '' } : EMPTY)
      setError('')
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      await onSave({ name: form.name.trim(), directory: form.directory.trim(), description: form.description.trim() })
      setOpen(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
          <DialogHeader>
            <DialogTitle data-testid="share-form-title">{share ? `Edytuj udział ${share.name}` : 'Nowy udział'}</DialogTitle>
            <DialogDescription>
              Udział to folder na serwerze udostępniony przez Sambę. Kto ma do niego dostęp, ustawisz w „Uprawnieniach”.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor={`${id}-name`}>Nazwa</Label>
            <Input
              data-testid="share-form-name"
              id={`${id}-name`}
              value={form.name}
              onChange={(e) => set('name')(e.target.value)}
              pattern="[A-Za-z0-9_\-]{1,40}"
              title="Litery bez polskich znaków, cyfry, _ i -"
              disabled={Boolean(share)}
              required
              autoFocus={!share}
            />
            <p className="text-xs text-muted-foreground">
              {share ? 'Nazwy udziału nie można zmienić.' : 'Litery bez polskich znaków, cyfry, „_” i „-”, do 40 znaków.'}
            </p>
          </div>
          {!share && (
            <div className="space-y-2">
              <Label htmlFor={`${id}-directory`}>Katalog (opcjonalnie)</Label>
              <Input
                data-testid="share-form-directory"
                id={`${id}-directory`}
                value={form.directory}
                onChange={(e) => set('directory')(e.target.value)}
                pattern="[A-Za-z0-9_\-]{1,40}"
                title="Litery bez polskich znaków, cyfry, _ i -"
                placeholder="Domyślnie taki jak nazwa"
              />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor={`${id}-description`}>Opis (opcjonalnie)</Label>
            <Input
              data-testid="share-form-description"
              id={`${id}-description`}
              value={form.description}
              onChange={(e) => set('description')(e.target.value)}
              maxLength={120}
              placeholder="np. Dokumenty działu kadr"
              autoFocus={Boolean(share)}
            />
          </div>
          {!share && <p className="text-sm text-muted-foreground">Nowy udział widzi każdy zalogowany użytkownik, dopóki nie ustawisz uprawnień.</p>}
          <FormError>{error}</FormError>
          <DialogFooter>
            <Button data-testid="share-form-cancel" type="button" variant="outline" onClick={() => setOpen(false)}>
              Anuluj
            </Button>
            <Button data-testid="share-form-submit" type="submit" disabled={saving || !form.name.trim()}>
              {saving ? 'Zapisywanie…' : share ? 'Zapisz' : 'Utwórz udział'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
