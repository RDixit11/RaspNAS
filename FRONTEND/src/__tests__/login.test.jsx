import { fireEvent, render, screen, waitFor } from 'test-utils'
import { useLocation } from 'react-router-dom'
import Login from '@/pages/Login'
import { useAuth } from '@/hooks/useAuth'

jest.mock('@/hooks/useAuth', () => ({
  useAuth: jest.fn(),
}))

function CurrentRoute() {
  const { pathname } = useLocation()
  return <span data-testid="current-route">{pathname}</span>
}

describe('Login', () => {
  const login = jest.fn()

  beforeEach(() => {
    login.mockReset()
    useAuth.mockReturnValue({ user: null, login })
  })

  it('renders the login form', () => {
    render(<Login />)

    expect(screen.getByRole('link')).toBeInTheDocument()
    expect(screen.getByLabelText('Nazwa użytkownika')).toBeInTheDocument()
    expect(screen.getByLabelText('Hasło')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Zaloguj' })).toBeInTheDocument()
  })

  it('submits the correct username and password', async () => {
    render(
      <>
        <Login />
        <CurrentRoute />
      </>,
      { route: '/login' },
    )

    fireEvent.change(screen.getByLabelText('Nazwa użytkownika'), { target: { value: 'admin' } })
    fireEvent.change(screen.getByLabelText('Hasło'), { target: { value: 'correctpassword' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zaloguj' }))

    await waitFor(() => {
      expect(login).toHaveBeenCalledWith({ username: 'admin', password: 'correctpassword' })
      expect(screen.getByTestId('current-route')).toHaveTextContent('/')
    })
  })

  it('shows an authentication error', async () => {
    login.mockRejectedValueOnce(new Error('Nieprawidłowa nazwa użytkownika lub hasło.'))
    render(
      <>
        <Login />
        <CurrentRoute />
      </>,
      { route: '/login' },
    )

    fireEvent.change(screen.getByLabelText('Nazwa użytkownika'), { target: { value: 'admin' } })
    fireEvent.change(screen.getByLabelText('Hasło'), { target: { value: 'wrongpass' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zaloguj' }))

    expect(await screen.findByText('Nieprawidłowa nazwa użytkownika lub hasło.')).toBeInTheDocument()
    expect(screen.getByTestId('current-route')).toHaveTextContent('/login')
  })

  it('shows the provided password when button is clicked', () => {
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
    render(
      <>
        <Login />
        <CurrentRoute />
      </>,
      { route: '/login' },
    )

    const logoLink = screen.getByRole('link')
    fireEvent.click(logoLink)

    await waitFor(() => {
      expect(screen.getByTestId('current-route')).toHaveTextContent('/')
    })
  })
})
