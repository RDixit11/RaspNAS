import { fireEvent, render, screen, waitFor } from 'test-utils'
import { Route, Routes } from 'react-router-dom'
import Files from '@/pages/Files'
import ShareFiles from '@/pages/ShareFiles'
import { downloadFile, getMyShares, makeDir, uploadFile } from '@/services/storage'
import { saveBlob } from '@/lib/files'

jest.mock('@/services/storage', () => ({
  downloadFile: jest.fn(),
  getMyShares: jest.fn(),
  makeDir: jest.fn(),
  uploadFile: jest.fn(),
}))

jest.mock('@/lib/files', () => ({
  ...jest.requireActual('@/lib/files'),
  saveBlob: jest.fn(),
}))

const share = {
  name: 'Documents',
  access: 'write',
  contents: [
    { name: 'report.txt', type: 'file', size: 512 },
    { name: 'Archive', type: 'directory', children: [] },
  ],
}

const readOnlyShare = {
  name: 'Archive',
  access: 'read',
  contents: [{ name: 'backup.zip', type: 'file', size: 512 }],
}

async function openShare() {
  getMyShares.mockResolvedValue([share])
  render(
    <Routes>
      <Route path="/pliki" element={<Files />} />
      <Route path="/pliki/:shareName" element={<ShareFiles />} />
    </Routes>,
    { route: '/pliki' },
  )

  fireEvent.click(await screen.findByRole('link', { name: /Documents/ }))
  await screen.findByRole('heading', { name: 'Documents' })
}

describe('Files', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    getMyShares.mockResolvedValue([])
    makeDir.mockResolvedValue({})
    uploadFile.mockResolvedValue({})
    downloadFile.mockResolvedValue(new Blob(['report content'], { type: 'text/plain' }))
  })

  it('renders the files page and loads shares', async () => {
    let resolveShares
    getMyShares.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveShares = resolve
        }),
    )

    render(<Files />)

    expect(screen.getByRole('heading', { name: 'Pliki' })).toBeInTheDocument()
    expect(screen.getByTestId('files-loading')).toBeInTheDocument()
    expect(getMyShares).toHaveBeenCalledTimes(1)

    resolveShares([])

    expect(await screen.findByText('Brak dostępnych udziałów')).toBeInTheDocument()
    expect(screen.queryByTestId('files-loading')).not.toBeInTheDocument()
  })

  it('renders available shares with access and calculated size', async () => {
    getMyShares.mockResolvedValue([share, readOnlyShare])

    render(<Files />)

    const documentsLink = await screen.findByRole('link', { name: /Documents/ })
    expect(documentsLink).toHaveAttribute('href', '/pliki/Documents')
    expect(documentsLink).toHaveTextContent('Zapis')
    expect(documentsLink).toHaveTextContent('512 B')

    const archiveLink = screen.getByRole('link', { name: /Archive/ })
    expect(archiveLink).toHaveAttribute('href', '/pliki/Archive')
    expect(archiveLink).toHaveTextContent('Odczyt')
    expect(archiveLink).toHaveTextContent('512 B')
  })

  it('shows an error when shares cannot be loaded', async () => {
    getMyShares.mockRejectedValue(new Error('Could not fetch shares'))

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
      expect(makeDir).toHaveBeenCalledWith('Documents', '/New folder')
    })
  })

  it('uploads a selected file to the opened share', async () => {
    await openShare()

    const file = new File(['report content'], 'upload.txt', { type: 'text/plain' })
    fireEvent.click(screen.getByTestId('files-upload'))
    fireEvent.change(screen.getByTestId('files-upload-input'), { target: { files: [file] } })

    await waitFor(() => {
      expect(uploadFile).toHaveBeenCalledWith('Documents', '/upload.txt', file, expect.any(Function))
    })
  })

  it('copies the share path and downloads a file', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })
    const blob = new Blob(['report content'], { type: 'text/plain' })
    downloadFile.mockResolvedValue(blob)

    await openShare()

    fireEvent.click(screen.getByTestId('share-path-copy-smb'))
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(`\\\\${window.location.hostname}\\Documents`),
    )

    const downloadButton = screen.getByTestId('files-download-report.txt')
    expect(downloadButton).toHaveAttribute('aria-label', 'Pobierz report.txt')
    fireEvent.click(downloadButton)

    await waitFor(() => {
      expect(downloadFile).toHaveBeenCalledWith('Documents', '/report.txt')
      expect(saveBlob).toHaveBeenCalledWith(blob, 'report.txt')
    })
  })

  it.skip('deletes a file after confirmation (delete is not available in the current file browser)', async () => {
    await openShare()

    fireEvent.click(await screen.findByTestId('files-delete-report.txt'))
    fireEvent.click(await screen.findByTestId('files-delete-confirm-report.txt'))
  })

  it.skip('moves a file to a selected folder (move is not available in the current file browser)', async () => {
    await openShare()

    fireEvent.click(await screen.findByTestId('files-move-report.txt'))
    fireEvent.click(await screen.findByTestId('move-destination-/Archive'))
    fireEvent.click(screen.getByTestId('move-submit'))
  })
})
