import { fireEvent, render, screen, waitFor } from 'test-utils'
import Shares from '@/pages/admin/Shares'
import { createShare, deleteShare, listShares, updateShare } from '@/services/shares'
import { listGroups } from '@/services/groups'
import { listUsers } from '@/services/users'

jest.mock('@/services/shares', () => ({
  createShare: jest.fn(),
  deleteShare: jest.fn(),
  listShares: jest.fn(),
  updateShare: jest.fn(),
}))

jest.mock('@/services/groups', () => ({
  listGroups: jest.fn(),
}))

jest.mock('@/services/users', () => ({
  listUsers: jest.fn(),
}))

const documents = {
  name: 'Documents',
  config: {
    comment: 'Files for the team',
    path: '/srv/samba/Documents',
    'read only': 'yes',
  },
  validUsers: 'alice bob',
  writeUsers: 'bob',
}

describe('Shares', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    listShares.mockResolvedValue([documents])
    listGroups.mockResolvedValue([])
    listUsers.mockResolvedValue([
      { id: 'alice', username: 'alice', role: 'user', active: true },
      { id: 'bob', username: 'bob', role: 'user', active: false },
      { id: 'admin', username: 'root', role: 'admin', active: true },
    ])
    createShare.mockResolvedValue(documents)
    updateShare.mockResolvedValue(documents)
    deleteShare.mockResolvedValue(undefined)
  })

  it('renders the shares page and share details while loading and after success', async () => {
    let resolveShares
    listShares.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveShares = resolve
        }),
    )

    render(<Shares />)

    expect(screen.getByTestId('shares-header')).toBeInTheDocument()
    expect(screen.getByTestId('shares-loading')).toBeInTheDocument()

    resolveShares([documents])

    expect(await screen.findByTestId('share-link-Documents')).toHaveAttribute('href', '/pliki/Documents')
    expect(screen.getByTestId('share-description-Documents')).toHaveTextContent('Files for the team')
    expect(screen.getByTestId('share-path-copy-smb')).toBeInTheDocument()
  })

  it('shows an error when shares cannot be loaded', async () => {
    listShares.mockRejectedValue(new Error('Could not fetch shares'))

    render(<Shares />)

    expect(await screen.findByTestId('shares-error')).toBeInTheDocument()
    expect(screen.getByTestId('shares-error')).toHaveTextContent('Could not fetch shares')
  })

  it('creates a share with the entered details and protocols', async () => {
    render(<Shares />)
    await screen.findByTestId('share-link-Documents')

    fireEvent.click(screen.getByTestId('share-create'))
    fireEvent.change(screen.getByTestId('share-form-name'), { target: { value: 'Backup' } })
    fireEvent.change(screen.getByTestId('share-form-description'), { target: { value: 'Archived files' } })
    fireEvent.click(screen.getByTestId('share-form-submit'))

    await waitFor(() =>
      expect(createShare).toHaveBeenCalledWith({
        name: 'Backup',
        directory: '',
        description: 'Archived files',
      }),
    )
    await waitFor(() => expect(listShares).toHaveBeenCalledTimes(2))
  })

  it('edits an existing share', async () => {
    render(<Shares />)
    await screen.findByTestId('share-link-Documents')

    fireEvent.click(screen.getByTestId('share-edit-Documents'))
    expect(await screen.findByTestId('share-form-title')).toBeInTheDocument()

    fireEvent.change(screen.getByTestId('share-form-description'), { target: { value: 'Updated description' } })
    fireEvent.click(screen.getByTestId('share-form-submit'))

    await waitFor(() =>
      expect(updateShare).toHaveBeenCalledWith('Documents', { comment: 'Updated description' }),
    )
  })

  it('loads users and saves share permissions', async () => {
    render(<Shares />)
    await screen.findByTestId('share-link-Documents')

    fireEvent.click(screen.getByTestId('share-permissions-Documents'))

    expect(await screen.findByTestId('permissions-dialog-title')).toBeInTheDocument()
    expect(await screen.findByTestId('permissions-subjects')).toBeInTheDocument()
    expect(screen.getByText('alice')).toBeInTheDocument()
    expect(screen.getByTestId('permissions-select-alice')).toBeInTheDocument()
    expect(screen.getByTestId('permissions-select-bob')).toBeInTheDocument()

    fireEvent.click(screen.getByTestId('permissions-submit'))

    await waitFor(() =>
      expect(updateShare).toHaveBeenCalledWith('Documents', {
        'valid users': 'alice bob',
        'read list': '',
        'write list': 'bob',
        'read only': 'yes',
      }),
    )
  })

  it('deletes a share after confirmation', async () => {
    render(<Shares />)
    await screen.findByTestId('share-link-Documents')

    fireEvent.click(screen.getByTestId('share-delete-Documents'))
    fireEvent.click(await screen.findByTestId('share-delete-confirm-Documents'))

    await waitFor(() => expect(deleteShare).toHaveBeenCalledWith('Documents'))
    await waitFor(() => expect(listShares).toHaveBeenCalledTimes(2))
  })
})
