import userEvent from '@testing-library/user-event'
import { fireEvent, render, screen, waitFor } from 'test-utils'
import Users from '@/pages/admin/Users'
import { useAuth } from '@/hooks/useAuth'
import { createUser, deleteUser, kickUser, listUsers, updateUser } from '@/services/users'

jest.mock('@/hooks/useAuth', () => ({
  useAuth: jest.fn(),
}))

jest.mock('@/services/users', () => ({
  createUser: jest.fn(),
  deleteUser: jest.fn(),
  kickUser: jest.fn(),
  listUsers: jest.fn(),
  updateUser: jest.fn(),
}))

const currentUser = {
  id: 'admin-1',
  username: 'admin',
  role: 'admin',
  active: true,
  shares: 0,
}

const regularUser = {
  id: 'user-1',
  username: 'alice',
  role: 'user',
  active: true,
  shares: 2,
  lastLoginAt: '2026-01-01T00:00:00Z',
}

const lockedUser = {
  id: 'user-2',
  username: 'bob',
  role: 'user',
  active: false,
  shares: 0,
  lastLoginAt: null,
}

describe('Users', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    useAuth.mockReturnValue({ user: currentUser })
    listUsers.mockResolvedValue([currentUser, regularUser, lockedUser])
    createUser.mockResolvedValue({ id: 'user-3', username: 'new-user' })
    updateUser.mockResolvedValue({})
    deleteUser.mockResolvedValue(undefined)
    kickUser.mockResolvedValue(undefined)
  })

  it('renders the page, loading state, and user rows', async () => {
    let resolveUsers
    listUsers.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveUsers = resolve
        }),
    )

    render(<Users />, { route: '/uzytkownicy' })

    expect(screen.getByTestId('users-header')).toBeInTheDocument()
    expect(screen.getByTestId('users-loading')).toBeInTheDocument()

    resolveUsers([currentUser, regularUser, lockedUser])

    expect(await screen.findByTestId('users-list')).toBeInTheDocument()
    expect(screen.getByTestId('user-row-admin-1')).toBeInTheDocument()
    expect(screen.getByTestId('user-name-user-1')).toBeInTheDocument()
    expect(screen.getByTestId('user-self-admin-1')).toBeInTheDocument()
    expect(screen.getByTestId('user-role-user-2')).toHaveTextContent('Użytkownik')
  })

  it('shows an error when the user list cannot be loaded', async () => {
    listUsers.mockRejectedValue(new Error('Could not fetch users'))

    render(<Users />)

    expect(await screen.findByTestId('users-error')).toHaveTextContent('Could not fetch users')
  })

  it('creates a user with the default role', async () => {
    render(<Users />)
    await screen.findByTestId('users-list')

    fireEvent.click(screen.getByTestId('user-create'))
    expect(await screen.findByTestId('user-form-title')).toBeInTheDocument()
    fireEvent.change(screen.getByTestId('user-form-username'), { target: { value: 'new-user' } })
    fireEvent.change(screen.getByTestId('user-form-password'), { target: { value: 'initial-password' } })
    expect(screen.getByTestId('user-form-role')).toHaveTextContent('Użytkownik')
    fireEvent.click(screen.getByTestId('user-form-submit'))

    await waitFor(() =>
      expect(createUser).toHaveBeenCalledWith({
        username: 'new-user',
        password: 'initial-password',
        email: '',
        role: 'user',
      }),
    )
    await waitFor(() => expect(listUsers).toHaveBeenCalledTimes(2))
  })

  it('changes a user role from the actions menu', async () => {
    const user = userEvent.setup()
    render(<Users />)
    await screen.findByTestId('users-list')

    await user.click(screen.getByTestId('user-actions-user-1'))
    await user.click(await screen.findByTestId('user-role-toggle-user-1'))

    await waitFor(() => expect(updateUser).toHaveBeenCalledWith('user-1', { role: 'admin' }))
    await waitFor(() => expect(listUsers).toHaveBeenCalledTimes(2))
  })

  it('sets a new password for a user', async () => {
    const user = userEvent.setup()
    render(<Users />)
    await screen.findByTestId('users-list')

    await user.click(screen.getByTestId('user-actions-user-1'))
    await user.click(await screen.findByTestId('user-password-open-user-1'))
    expect(await screen.findByTestId('user-password-title')).toBeInTheDocument()
    fireEvent.change(screen.getByTestId('user-password-input'), { target: { value: 'new-password' } })
    fireEvent.click(screen.getByTestId('user-password-submit'))

    await waitFor(() => expect(updateUser).toHaveBeenCalledWith('user-1', { password: 'new-password' }))
  })

  it.skip('locks an account after confirmation and unlocks a locked account', async () => {
    const user = userEvent.setup()
    render(<Users />)
    await screen.findByTestId('users-list')

    await user.click(screen.getByTestId('user-actions-user-1'))
    await user.click(await screen.findByTestId('user-lock-user-1'))
    expect(await screen.findByTestId('user-confirm-title')).toBeInTheDocument()
    fireEvent.click(screen.getByTestId('user-confirm-action'))

    await waitFor(() => expect(updateUser).toHaveBeenCalledWith('user-1', { active: false }))

    await user.click(screen.getByTestId('user-actions-user-2'))
    await user.click(await screen.findByTestId('user-unlock-user-2'))

    await waitFor(() => expect(updateUser).toHaveBeenCalledWith('user-2', { active: true }))
  })

  it('deletes an account after confirmation', async () => {
    const user = userEvent.setup()
    render(<Users />)
    await screen.findByTestId('users-list')

    await user.click(screen.getByTestId('user-actions-user-1'))
    await user.click(await screen.findByTestId('user-delete-user-1'))
    expect(await screen.findByTestId('user-confirm-title')).toBeInTheDocument()
    fireEvent.click(screen.getByTestId('user-confirm-action'))

    await waitFor(() => expect(deleteUser).toHaveBeenCalledWith('user-1'))
  })

  it('logs out another user after confirmation', async () => {
    const user = userEvent.setup()
    render(<Users />)
    await screen.findByTestId('users-list')

    await user.click(screen.getByTestId('user-actions-user-1'))
    await user.click(await screen.findByTestId('user-kick-user-1'))
    expect(await screen.findByTestId('user-confirm-title')).toHaveTextContent('Wylogować alice?')
    fireEvent.click(screen.getByTestId('user-confirm-action'))

    await waitFor(() => expect(kickUser).toHaveBeenCalledWith('user-1'))
  })

  it('prevents changing or deleting the current account', async () => {
    const user = userEvent.setup()
    render(<Users />)
    await screen.findByTestId('users-list')

    await user.click(screen.getByTestId('user-actions-admin-1'))

    expect(await screen.findByTestId('user-role-toggle-admin-1')).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByTestId('user-kick-admin-1')).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByTestId('user-delete-admin-1')).toHaveAttribute('aria-disabled', 'true')
    expect(updateUser).not.toHaveBeenCalled()
    expect(kickUser).not.toHaveBeenCalled()
    expect(deleteUser).not.toHaveBeenCalled()
  })
})
