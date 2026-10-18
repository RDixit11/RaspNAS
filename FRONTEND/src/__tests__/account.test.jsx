import { fireEvent, render, screen, waitFor } from 'test-utils'
import Account from '@/pages/Account'
import { useAuth } from '@/hooks/useAuth'
import { changePassword } from '@/services/account'

jest.mock('@/hooks/useAuth', () => ({
  useAuth: jest.fn(),
}))

jest.mock('@/services/account', () => ({
    changePassword: jest.fn(),
}))

describe('Account', () => {
    
    beforeEach(() => {
        jest.clearAllMocks()

        useAuth.mockReturnValue({ 
            user: { name: 'admin' }, 
            changePassword
        })
    })

    it('renders the account page', () => {
        render(<Account />)

        expect(screen.getByText('Konto i bezpieczeństwo')).toBeInTheDocument()
        expect(screen.getByText('Hasło')).toBeInTheDocument()
        expect(screen.getByText('Co najmniej 6 znaków.')).toBeInTheDocument()
        expect(screen.getByText('Hasło')).toBeInTheDocument()
        expect(screen.getByLabelText('Obecne hasło')).toBeInTheDocument()
        expect(screen.getByLabelText('Nowe hasło')).toBeInTheDocument()
        expect(screen.getByLabelText('Powtórz nowe hasło')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Zmień hasło' })).toBeInTheDocument()

        expect(screen.getByText('Weryfikacja dwuetapowa')).toBeInTheDocument()

        expect(screen.getByText('Menedżer plików')).toBeInTheDocument()
        expect(screen.getByText('Ustawienie zapisane w tej przeglądarce.')).toBeInTheDocument()
        expect(screen.getByLabelText('Pytaj przed przeniesieniem przeciągniętego pliku')).toBeInTheDocument()
    })

    it('fills correctly and submits the password change form', async () => {
        changePassword.mockResolvedValueOnce({ success: true })

        render(<Account />)

        fireEvent.input(screen.getByLabelText('Obecne hasło'), { target: { value: 'oldpassword' } })
        fireEvent.input(screen.getByLabelText('Nowe hasło'), { target: { value: 'newpassword' } })
        fireEvent.input(screen.getByLabelText('Powtórz nowe hasło'), { target: { value: 'newpassword' } })

        const form = screen.getByRole('button', { name: 'Zmień hasło' }).closest('form')
        fireEvent.submit(form)

        await waitFor(() => {
            expect(changePassword).toHaveBeenCalledWith('oldpassword', 'newpassword')
            expect(screen.getByText('Hasło zostało zmienione.')).toBeInTheDocument()
        })
    })

    it('shows an error message when passwords do not match', async () => {
        render(<Account />)
        
        fireEvent.input(screen.getByLabelText('Obecne hasło'), { target: { value: 'oldpassword' } })
        fireEvent.input(screen.getByLabelText('Nowe hasło'), { target: { value: 'newpassword' } })
        fireEvent.input(screen.getByLabelText('Powtórz nowe hasło'), { target: { value: 'differentpassword' } })
        fireEvent.submit(screen.getByRole('button', { name: 'Zmień hasło' }).closest('form'))

        await waitFor(() => {
            expect(screen.getByText('Nowe hasła nie są takie same.')).toBeInTheDocument()
        })
    })

    it('shows an error message when current password is incorrect', async () => {
        render(<Account />)

        changePassword.mockRejectedValueOnce(new Error('Obecne hasło jest nieprawidłowe.'))
        
        fireEvent.input(screen.getByLabelText('Obecne hasło'), { target: { value: 'wrongpassword' } })
        fireEvent.input(screen.getByLabelText('Nowe hasło'), { target: { value: 'newpassword' } })
        fireEvent.input(screen.getByLabelText('Powtórz nowe hasło'), { target: { value: 'newpassword' } })
        fireEvent.submit(screen.getByRole('button', { name: 'Zmień hasło' }).closest('form'))

        await waitFor(() => {
            expect(changePassword).toHaveBeenCalledWith('wrongpassword', 'newpassword')
            expect(screen.getByText('Obecne hasło jest nieprawidłowe.')).toBeInTheDocument()
        })
    })

    it('shows if fields are required', async () => {
        render(<Account />)

        fireEvent.submit(screen.getByRole('button', { name: 'Zmień hasło' }).closest('form'))

        const currentPassInput = screen.getByLabelText('Obecne hasło')
        const newPassInput = screen.getByLabelText('Nowe hasło')
        const confirmPassInput = screen.getByLabelText('Powtórz nowe hasło')

        await waitFor(() => {
            expect(currentPassInput).toBeRequired()
            expect(newPassInput).toBeRequired()
            expect(confirmPassInput).toBeRequired()
        })
    })

    it('shows if new password is too short', async () => {
        render(<Account />)
        
        fireEvent.input(screen.getByLabelText('Obecne hasło'), { target: { value: 'oldpassword' } })
        fireEvent.input(screen.getByLabelText('Nowe hasło'), { target: { value: 'short' } })
        fireEvent.input(screen.getByLabelText('Powtórz nowe hasło'), { target: { value: 'short' } })
        fireEvent.submit(screen.getByRole('button', { name: 'Zmień hasło' }).closest('form'))

        const newPassInput = screen.getByLabelText('Nowe hasło')

        await waitFor(() => {
            expect(newPassInput).toHaveAttribute('minLength', '6')
        })
    })
})