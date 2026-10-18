import { fireEvent, render, screen, waitFor } from 'test-utils'
import Login from '@/pages/Login'
import { useAuth } from '@/hooks/useAuth'

jest.mock('@/hooks/useAuth', () => ({
  useAuth: jest.fn(),
}))

describe('Login', () => {
  const login = jest.fn()

  beforeEach(() => {
    login.mockReset()
    useAuth.mockReturnValue({ user: null, login })
  })

  it('renders the login form', async () => {
    render(<Login />)
    
    expect(screen.getByRole('link')).toBeInTheDocument()
    expect(screen.getByText('Zaloguj się')).toBeInTheDocument()
    expect(screen.getByText('Panel serwera NAS. Konto zakłada administrator.')).toBeInTheDocument()
    expect(screen.getByLabelText('Nazwa użytkownika')).toBeInTheDocument()
    expect(screen.getByLabelText('Hasło')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Zaloguj' })).toBeInTheDocument()
  })

  it('submits the entered username and password', async () => {
    render(<Login />)

    fireEvent.change(screen.getByLabelText('Nazwa użytkownika'), { target: { value: 'admin' } })
    fireEvent.change(screen.getByLabelText('Hasło'), { target: { value: 'correctpassword' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zaloguj' }))

    await waitFor(() => {
      expect(login).toHaveBeenCalledWith({ username: 'admin', password: 'correctpassword' })
    })
  })

  it('shows an authentication error', async () => {
    login.mockRejectedValue(new Error('Nieprawidłowa nazwa użytkownika lub hasło.'))
    render(<Login />)

    fireEvent.change(screen.getByLabelText('Nazwa użytkownika'), { target: { value: 'admin' } })
    fireEvent.change(screen.getByLabelText('Hasło'), { target: { value: 'wrongpass' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zaloguj' }))

    expect(await screen.findByText('Nieprawidłowa nazwa użytkownika lub hasło.')).toBeTruthy()
  })
  
  it('shows the provided password when button is clicked', async () => {
    render(<Login />)

    const passwordInput = screen.getByLabelText('Hasło')
    const toggleButton = screen.getByRole('button', { name: 'Pokaż hasło' })

    expect(passwordInput).toHaveAttribute('type', 'password')
    fireEvent.click(toggleButton)
    expect(passwordInput).toHaveAttribute('type', 'text')
    fireEvent.click(toggleButton)
    expect(passwordInput).toHaveAttribute('type', 'password')
  })

  it('returns to the / route when the logo is clicked', async () => {
    render(<Login />)
    
    const logoLink = screen.getByRole('link')
    fireEvent.click(logoLink)

    await waitFor(() => {
        expect(window.location.pathname).toBe('/')
    })
  })
})
