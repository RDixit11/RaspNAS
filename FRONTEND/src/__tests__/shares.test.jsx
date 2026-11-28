import { fireEvent, render, screen, waitFor } from 'test-utils'
import Shares from '@/pages/admin/Shares'
import { useCluster } from '@/hooks/useCluster'
import { createShare, deleteShare, listShares, updateShare } from '@/services/shares'
import { listUsers } from '@/services/users'

jest.mock('@/hooks/useCluster', () => ({
  useCluster: jest.fn(),
}))

jest.mock('@/services/shares', () => ({
  createShare: jest.fn(),
  deleteShare: jest.fn(),
  listShares: jest.fn(),
  updateShare: jest.fn(),
}))

jest.mock('@/services/users', () => ({
  listUsers: jest.fn(),
}))

const documents = {
  id: 'documents',
  name: 'Documents',
  description: 'Files for the team',
  usedBytes: 2 * 1024 * 1024,
  smb: true,
  nfs: false,
  smbPath: '\\\\nas\\documents',
  nfsPath: '/mnt/documents',
  permissions: { alice: 'read', bob: 'write' },
}

describe('Shares', () => {
  const reloadCluster = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    listShares.mockResolvedValue([documents])
    listUsers.mockResolvedValue([
      { id: 'alice', username: 'alice', role: 'user', active: true },
      { id: 'bob', username: 'bob', role: 'user', active: false },
      { id: 'admin', username: 'root', role: 'admin', active: true },
    ])
    createShare.mockResolvedValue(documents)
    updateShare.mockResolvedValue(documents)
    deleteShare.mockResolvedValue(undefined)
    useCluster.mockReturnValue({ data: {}, reload: reloadCluster })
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

    expect(await screen.findByTestId('share-link-documents')).toHaveAttribute('href', '/pliki/documents')
    expect(screen.getByTestId('share-description-documents')).toBeInTheDocument()
    expect(screen.getByTestId('share-smb-documents')).toBeInTheDocument()
  })

  it('shows an error when shares cannot be loaded', async () => {
    listShares.mockRejectedValue(new Error('Could not fetch shares'))

    render(<Shares />)

    expect(await screen.findByTestId('shares-error')).toBeInTheDocument()
    expect(screen.getByTestId('shares-error')).toHaveTextContent('Could not fetch shares')
  })

  it('creates a share with the entered details and protocols', async () => {
    render(<Shares />)
    await screen.findByTestId('share-link-documents')

    fireEvent.click(screen.getByTestId('share-create'))
    fireEvent.change(screen.getByTestId('share-form-name'), { target: { value: 'Backup' } })
    fireEvent.change(screen.getByTestId('share-form-description'), { target: { value: 'Archived files' } })
    fireEvent.click(screen.getByTestId('share-form-nfs'))
    fireEvent.click(screen.getByTestId('share-form-submit'))

    await waitFor(() =>
      expect(createShare).toHaveBeenCalledWith({
        name: 'Backup',
        description: 'Archived files',
        smb: true,
        nfs: true,
      }),
    )
    expect(reloadCluster).toHaveBeenCalled()
  })

  it('edits an existing share', async () => {
    render(<Shares />)
    await screen.findByTestId('share-link-documents')

    fireEvent.click(screen.getByTestId('share-edit-documents'))
    expect(await screen.findByTestId('share-form-title')).toBeInTheDocument()

    fireEvent.change(screen.getByTestId('share-form-name'), { target: { value: 'Team documents' } })
    fireEvent.change(screen.getByTestId('share-form-description'), { target: { value: 'Updated description' } })
    fireEvent.click(screen.getByTestId('share-form-nfs'))
    fireEvent.click(screen.getByTestId('share-form-submit'))

    await waitFor(() =>
      expect(updateShare).toHaveBeenCalledWith('documents', {
        name: 'Team documents',
        description: 'Updated description',
        smb: true,
        nfs: true,
      }),
    )
  })

  it('loads users and saves share permissions', async () => {
    render(<Shares />)
    await screen.findByTestId('share-link-documents')

    fireEvent.click(screen.getByTestId('share-permissions-documents'))

    expect(await screen.findByTestId('permissions-dialog-title')).toBeInTheDocument()
    expect(screen.getByTestId('permissions-users')).toBeInTheDocument()
    expect(screen.getByText('alice')).toBeInTheDocument()
    expect(screen.getByTestId('permissions-select-alice')).toBeInTheDocument()
    expect(screen.getByTestId('permissions-select-bob')).toBeInTheDocument()

    fireEvent.click(screen.getByTestId('permissions-submit'))

    await waitFor(() =>
      expect(updateShare).toHaveBeenCalledWith('documents', {
        permissions: { alice: 'read', bob: 'write' },
      }),
    )
  })

  it('deletes a share after confirmation', async () => {
    render(<Shares />)
    await screen.findByTestId('share-link-documents')

    fireEvent.click(screen.getByTestId('share-delete-documents'))
    fireEvent.click(await screen.findByTestId('share-delete-confirm-documents'))

    await waitFor(() => expect(deleteShare).toHaveBeenCalledWith('documents'))
    expect(reloadCluster).toHaveBeenCalled()
  })
})
