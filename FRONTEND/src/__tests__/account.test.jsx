import { fireEvent, render, screen, waitFor } from 'test-utils'
import Account from '@/pages/Account'
import { useAuth } from '@/hooks/useAuth'

jest.mock('@/hooks/useAuth', () => ({
  useAuth: jest.fn(),
}))

const changePassword = jest.fn()

describe('Account', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    useAuth.mockReturnValue({
      user: { username: 'admin', role: 'admin' },
      isAdmin: true,
    })
  })

  it('renders the account page for an admin', () => {
    render(<Account />)

    const header = screen.getByTestId('account-header')
    expect(header).toHaveTextContent('Konto i bezpieczeństwo')
    expect(header.parentElement).toHaveTextContent('admin · Administrator')
    expect(screen.getByTestId('password-info-card')).toHaveTextContent(
      'Swoje hasło zmienisz w sekcji Użytkownicy → Ustaw nowe hasło.',
    )
    expect(screen.getByTestId('two-factor-card')).toHaveTextContent('Wkrótce')
  })

  it('shows password guidance for a regular user', () => {
    useAuth.mockReturnValue({
      user: { username: 'alice', role: 'user' },
      isAdmin: false,
    })

    render(<Account />)

    expect(screen.getByTestId('account-header').parentElement).toHaveTextContent('alice · Użytkownik')
    expect(screen.getByTestId('password-info-card')).toHaveTextContent('Aby zmienić hasło, poproś administratora.')
  })

  // SKIPPED FOR NOW
  it.skip('submits a password change after a password form is added to the account page', async () => {
    changePassword.mockResolvedValueOnce({ success: true, message: 'Hasło zostało zmienione.' })
    render(<Account />)

    fireEvent.input(screen.getByTestId('current-password'), { target: { value: 'oldpassword' } })
    fireEvent.input(screen.getByTestId('new-password'), { target: { value: 'newpassword' } })
    fireEvent.input(screen.getByTestId('repeat-password'), { target: { value: 'newpassword' } })
    fireEvent.submit(screen.getByRole('button', { name: 'Zmień hasło' }).closest('form'))

    await waitFor(() => {
      expect(changePassword).toHaveBeenCalledWith('oldpassword', 'newpassword')
      expect(screen.getByTestId('password-changed-message')).toBeInTheDocument()
    })
  })

  // SKIPPED FOR NOW
  it.skip('shows a validation error when the new passwords do not match', async () => {
    changePassword.mockRejectedValueOnce(new Error('Nowe hasła testowe nie są takie same.'))
    render(<Account />)

    fireEvent.input(screen.getByTestId('current-password'), { target: { value: 'oldpassword' } })
    fireEvent.input(screen.getByTestId('new-password'), { target: { value: 'newpassword' } })
    fireEvent.input(screen.getByTestId('repeat-password'), { target: { value: 'differentpassword' } })
    fireEvent.submit(screen.getByRole('button', { name: 'Zmień hasło' }).closest('form'))

    expect(await screen.findByText('Nowe hasła testowe nie są takie same.')).toBeInTheDocument()
  })

  // SKIPPED FOR NOW
  it.skip('shows an error when the current password is incorrect', async () => {
    changePassword.mockRejectedValueOnce(new Error('Obecne hasło jest nieprawidłowe.'))
    render(<Account />)

    fireEvent.input(screen.getByTestId('current-password'), { target: { value: 'wrongpassword' } })
    fireEvent.input(screen.getByTestId('new-password'), { target: { value: 'newpassword' } })
    fireEvent.input(screen.getByTestId('repeat-password'), { target: { value: 'newpassword' } })
    fireEvent.submit(screen.getByRole('button', { name: 'Zmień hasło' }).closest('form'))

    await waitFor(() => {
      expect(changePassword).toHaveBeenCalledWith('wrongpassword', 'newpassword')
      expect(screen.getByText('Obecne hasło jest nieprawidłowe.')).toBeInTheDocument()
    })
  })

  // SKIPPED FOR NOW
  it.skip('requires all password fields when the password form is added', () => {
    render(<Account />)

    const form = screen.getByRole('button', { name: 'Zmień hasło' }).closest('form')
    fireEvent.submit(form)

    expect(screen.getByTestId('current-password')).toBeRequired()
    expect(screen.getByTestId('new-password')).toBeRequired()
    expect(screen.getByTestId('repeat-password')).toBeRequired()
  })

  // SKIPPED FOR NOW
  it.skip('rejects a password shorter than the minimum length', () => {
    render(<Account />)

    fireEvent.input(screen.getByTestId('current-password'), { target: { value: 'oldpassword' } })
    fireEvent.input(screen.getByTestId('new-password'), { target: { value: 'short' } })
    fireEvent.input(screen.getByTestId('repeat-password'), { target: { value: 'short' } })

    expect(screen.getByTestId('new-password')).toHaveAttribute('minLength', '6')
  })
})