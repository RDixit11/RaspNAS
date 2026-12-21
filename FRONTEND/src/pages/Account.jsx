import PageHeader from '@/components/PageHeader'
import StatusBadge from '@/components/StatusBadge'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/hooks/useAuth'
import { ROLE } from '@/lib/labels'

function PasswordInfoCard({ isAdmin }) {
  return (
    <Card data-testid="password-info-card">
      <CardHeader>
        <CardTitle>Hasło</CardTitle>
        <CardDescription>
          {isAdmin ? 'Swoje hasło zmienisz w sekcji Użytkownicy → Ustaw nowe hasło.' : 'Aby zmienić hasło, poproś administratora.'}
        </CardDescription>
      </CardHeader>
    </Card>
  )
}

function TwoFactorCard() {
  return (
    <Card data-testid="two-factor-card">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          Weryfikacja dwuetapowa <StatusBadge tone="off">Wkrótce</StatusBadge>
        </CardTitle>
      </CardHeader>
    </Card>
  )
}

export default function Account() {
  const { user, isAdmin } = useAuth()
  return (
    <>
      <PageHeader data-testid="account-header" title="Konto i bezpieczeństwo" description={`${user.username} · ${ROLE[user.role]}`} />
      <div className="grid grid-cols-1 content-start gap-6 lg:grid-cols-2">
        <PasswordInfoCard isAdmin={isAdmin} />
        <TwoFactorCard />
      </div>
    </>
  )
}
