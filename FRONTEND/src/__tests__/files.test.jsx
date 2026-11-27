import { fireEvent, render, screen, waitFor } from 'test-utils'
import { Route, Routes } from 'react-router-dom'
import { useCluster } from '@/hooks/useCluster'
import Files from '@/pages/Files'
import ShareFiles from '@/pages/ShareFiles'
import { createFolder, deleteEntry, fileUrl, listFiles, listFolders, moveEntry, uploadFiles } from '@/services/files'
import { listShares } from '@/services/shares'

jest.mock('@/services/shares', () => ({
  listShares: jest.fn(),
}))

jest.mock('@/services/files', () => ({
  createFolder: jest.fn(),
  deleteEntry: jest.fn(),
  fileUrl: jest.fn(),
  listFiles: jest.fn(),
  listFolders: jest.fn(),
  moveEntry: jest.fn(),
  uploadFiles: jest.fn(),
}))

jest.mock('@/hooks/useCluster', () => ({
  useCluster: jest.fn(),
}))

const share = {
  id: 'documents',
  name: 'Documents',
  description: 'Files for the team',
  access: 'write',
  usedBytes: 2 * 1024 * 1024,
  smb: true,
  nfs: true,
  smbPath: '\\\\nas\\documents',
  nfsPath: '/mnt/documents',
}

const entries = [
  { name: 'report.txt', type: 'file', size: 512, nodeId: 0, modifiedAt: '2026-01-01T00:00:00Z' },
  { name: 'Archive', type: 'dir', size: 0, nodeId: 0, modifiedAt: '2026-01-01T00:00:00Z' },
]

async function openShare() {
  listShares.mockResolvedValue([share])
  render(
    <Routes>
      <Route path="/pliki" element={<Files />} />
      <Route path="/pliki/:shareId" element={<ShareFiles />} />
    </Routes>,
    { route: '/pliki' },
  )

  fireEvent.click(await screen.findByRole('link', { name: /Documents/ }))
  await screen.findByRole('heading', { name: 'Documents' })
}

describe('Files', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    listShares.mockResolvedValue([])
    listFiles.mockResolvedValue({ path: '/', entries })
    listFolders.mockResolvedValue(['/', '/Archive'])
    createFolder.mockResolvedValue({})
    deleteEntry.mockResolvedValue({})
    fileUrl.mockImplementation((_shareId, path) => `/api/files${path}`)
    moveEntry.mockResolvedValue({})
    uploadFiles.mockResolvedValue({})
    useCluster.mockReturnValue({ data: { nodes: { items: [] } } })
  })

  it('renders the files page and loads shares', async () => {
    let resolveShares
    listShares.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveShares = resolve
        }),
    )

    render(<Files />)

    expect(screen.getByRole('heading', { name: 'Pliki' })).toBeInTheDocument()
    expect(screen.getByTestId('files-loading')).toBeInTheDocument()
    expect(listShares).toHaveBeenCalledTimes(1)

    resolveShares([])

    expect(await screen.findByText('Brak dostępnych udziałów')).toBeInTheDocument()
    expect(screen.queryByTestId('files-loading')).not.toBeInTheDocument()
  })

  it('renders available shares with access, size, and protocol details', async () => {
    listShares.mockResolvedValue([
      {
        id: 'documents',
        name: 'Documents',
        description: 'Files for the team',
        access: 'write',
        usedBytes: 2 * 1024 * 1024,
        smb: true,
        nfs: true,
      },
      {
        id: 'archive',
        name: 'Archive',
        description: '',
        access: 'read',
        usedBytes: 512,
        smb: false,
        nfs: true,
      },
    ])

    render(<Files />)

    const documentsLink = await screen.findByRole('link', { name: /Documents/ })
    expect(documentsLink).toHaveAttribute('href', '/pliki/documents')
    expect(documentsLink).toHaveTextContent('Files for the team')
    expect(documentsLink).toHaveTextContent('Zapis')
    expect(documentsLink).toHaveTextContent('2 MB · SMB, NFS')

    const archiveLink = screen.getByRole('link', { name: /Archive/ })
    expect(archiveLink).toHaveAttribute('href', '/pliki/archive')
    expect(archiveLink).toHaveTextContent('Bez opisu')
    expect(archiveLink).toHaveTextContent('Odczyt')
    expect(archiveLink).toHaveTextContent('512 B · NFS')
  })

  it('shows an error when shares cannot be loaded', async () => {
    listShares.mockRejectedValue(new Error('Could not fetch shares'))

    render(<Files />)

    expect(await screen.findByText('Could not fetch shares')).toBeInTheDocument()
    expect(screen.queryByText('Brak dostępnych udziałów')).not.toBeInTheDocument()
  })

  it('opens a share and creates a folder', async () => {
    await openShare()

    fireEvent.click(screen.getByTestId('files-new-folder'))
    fireEvent.change(screen.getByTestId('new-folder-name'), { target: { value: 'New folder' } })
    fireEvent.click(screen.getByTestId('new-folder-submit'))

    await waitFor(() => {
      expect(createFolder).toHaveBeenCalledWith('documents', '/', 'New folder')
    })
  })

  it('uploads a selected file to the opened share', async () => {
    await openShare()

    const file = new File(['report content'], 'upload.txt', { type: 'text/plain' })
    fireEvent.click(screen.getByTestId('files-upload'))
    fireEvent.change(screen.getByTestId('files-upload-input'), { target: { files: [file] } })

    await waitFor(() => {
      expect(uploadFiles).toHaveBeenCalledWith('documents', '/', [file], expect.any(Function))
    })
  })

  it('copies a share path and exposes the file download link', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    await openShare()

    fireEvent.click(screen.getByTestId('share-path-copy-smb'))
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('\\\\nas\\documents'))

    const downloadLink = await screen.findByTestId('files-download-report.txt')
    expect(downloadLink).toHaveAttribute('href', '/api/files/report.txt')
    expect(downloadLink).toHaveAttribute('download', 'report.txt')
    expect(fileUrl).toHaveBeenCalledWith('documents', '/report.txt', { download: true })
  })

  it('deletes a file after confirmation', async () => {
    await openShare()

    fireEvent.click(await screen.findByTestId('files-delete-report.txt'))
    fireEvent.click(await screen.findByTestId('files-delete-confirm-report.txt'))

    await waitFor(() => expect(deleteEntry).toHaveBeenCalledWith('documents', '/report.txt'))
  })

  it('moves a file to a selected folder', async () => {
    await openShare()

    fireEvent.click(await screen.findByTestId('files-move-report.txt'))
    fireEvent.click(await screen.findByTestId('move-destination-/Archive'))
    fireEvent.click(screen.getByTestId('move-submit'))

    await waitFor(() => expect(moveEntry).toHaveBeenCalledWith('documents', '/report.txt', '/Archive'))
  })
})