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

        expect(screen.getByTestId('account-header')).toBeInTheDocument()
        expect(screen.getByTestId('current-password')).toBeInTheDocument()
        expect(screen.getByTestId('new-password')).toBeInTheDocument()
        expect(screen.getByTestId('repeat-password')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Zmień hasło' })).toBeInTheDocument()
        expect(screen.getByTestId('two-factor-card')).toBeInTheDocument()
        expect(screen.getByTestId('files-card')).toBeInTheDocument()
        expect(screen.getByRole('switch')).toBeInTheDocument()
    })

    it('fills correctly and submits the password change form', async () => {
        changePassword.mockResolvedValueOnce({ success: true, message: 'Hasło zostało zmienione.' })

        render(<Account />)

        fireEvent.input(screen.getByTestId('current-password'), { target: { value: 'oldpassword' } })
        fireEvent.input(screen.getByTestId('new-password'), { target: { value: 'newpassword' } })
        fireEvent.input(screen.getByTestId('repeat-password'), { target: { value: 'newpassword' } })

        const form = screen.getByRole('button', { name: 'Zmień hasło' }).closest('form')
        fireEvent.submit(form)

        await waitFor(() => {
            expect(changePassword).toHaveBeenCalledWith('oldpassword', 'newpassword')
            expect(screen.getByTestId('password-changed-message')).toBeInTheDocument()
        })
    })

    it('shows an error message when passwords do not match', async () => {
        render(<Account />)
        
        changePassword.mockRejectedValue(new Error('Nowe hasła testowe nie są takie same.'))

        fireEvent.input(screen.getByTestId('current-password'), { target: { value: 'oldpassword' } })
        fireEvent.input(screen.getByTestId('new-password'), { target: { value: 'newpassword' } })
        fireEvent.input(screen.getByTestId('repeat-password'), { target: { value: 'differentpassword' } })
        fireEvent.submit(screen.getByRole('button', { name: 'Zmień hasło' }).closest('form'))

        await waitFor(() => {
                expect(screen.findByText('Nowe hasła testowe nie są takie same.')).toBeTruthy()
        })
    })

    it('shows an error message when current password is incorrect', async () => {
        render(<Account />)

        changePassword.mockRejectedValueOnce(new Error('Obecne hasło jest nieprawidłowe.'))
        
        fireEvent.input(screen.getByTestId('current-password'), { target: { value: 'wrongpassword' } })
        fireEvent.input(screen.getByTestId('new-password'), { target: { value: 'newpassword' } })
        fireEvent.input(screen.getByTestId('repeat-password'), { target: { value: 'newpassword' } })
        fireEvent.submit(screen.getByRole('button', { name: 'Zmień hasło' }).closest('form'))

        await waitFor(() => {
            expect(changePassword).toHaveBeenCalledWith('wrongpassword', 'newpassword')
            expect(screen.getByText('Obecne hasło jest nieprawidłowe.')).toBeInTheDocument()
        })
    })

    it('shows if fields are required', async () => {
        render(<Account />)

        fireEvent.submit(screen.getByRole('button', { name: 'Zmień hasło' }).closest('form'))

        const currentPassInput = screen.getByTestId('current-password')
        const newPassInput = screen.getByTestId('new-password')
        const confirmPassInput = screen.getByTestId('repeat-password')

        await waitFor(() => {
            expect(currentPassInput).toBeRequired()
            expect(newPassInput).toBeRequired()
            expect(confirmPassInput).toBeRequired()
        })
    })

    it('shows if new password is too short', async () => {
        render(<Account />)
        
        fireEvent.input(screen.getByTestId('current-password'), { target: { value: 'oldpassword' } })
        fireEvent.input(screen.getByTestId('new-password'), { target: { value: 'short' } })
        fireEvent.input(screen.getByTestId('repeat-password'), { target: { value: 'short' } })
        fireEvent.submit(screen.getByRole('button', { name: 'Zmień hasło' }).closest('form'))

        const newPassInput = screen.getByTestId('new-password')

        await waitFor(() => {
            expect(newPassInput).toHaveAttribute('minLength', '6')
        })
    })
})