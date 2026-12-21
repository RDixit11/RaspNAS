// Polskie nazwy stanów zwracanych przez API

export const ACCESS = {
  write: 'Odczyt i zapis',
  read: 'Tylko odczyt',
}

export const ROLE = {
  admin: 'Administrator',
  user: 'Użytkownik',
}

// klasy kolorów dla „tonów” stanu — kropki i plakietki w obu motywach
export const TONE_DOT = {
  ok: 'bg-emerald-500',
  warning: 'bg-amber-500',
  error: 'bg-red-500',
  info: 'bg-sky-500',
  off: 'bg-neutral-400 dark:bg-neutral-500',
}

export const TONE_BADGE = {
  ok: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  warning: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  error: 'bg-red-500/15 text-red-700 dark:text-red-300',
  info: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  off: 'bg-muted text-muted-foreground',
}
