import userEvent from '@testing-library/user-event'
import { fireEvent, render, screen, waitFor } from 'test-utils'
import { listShares } from '@/services/shares'

jest.mock('@/services/shares', () => ({
  listShares: jest.fn(),
}))

const mocks = {
  useCluster: jest.fn(),
  createBackup: jest.fn(),
  deleteBackup: jest.fn(),
  listBackups: jest.fn(),
  runBackup: jest.fn(),
}

async function loadBackupsPage() {
  jest.doMock('@/hooks/useCluster', () => ({ useCluster: mocks.useCluster }), { virtual: true })
  jest.doMock(
    '@/services/backups',
    () => ({
      createBackup: mocks.createBackup,
      deleteBackup: mocks.deleteBackup,
      listBackups: mocks.listBackups,
      runBackup: mocks.runBackup,
    }),
    { virtual: true },
  )

  return (await import('@/pages/admin/Backups')).default
}

const share = {
  id: 'documents',
  name: 'Documents',
  usedBytes: 2 * 1024 * 1024,
}

const node = {
  id: 'storage-1',
  name: 'Storage node',
}

const job = {
  id: 'nightly-docs',
  name: 'Nightly documents',
  shareIds: ['documents'],
  destination: 'storage-1',
  schedule: { days: [0, 1, 2, 3, 4], time: '22:00' },
  running: false,
  progress: 0,
  lastStatus: 'success',
  lastRunAt: '2026-01-03T22:00:00Z',
  lastSizeBytes: 1024 * 1024,
}

describe('Backups', () => {
  const reloadCluster = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    mocks.useCluster.mockReturnValue({
      data: { nodes: { items: [node] } },
      reload: reloadCluster,
    })
    mocks.listBackups.mockResolvedValue([job])
    listShares.mockResolvedValue([share])
    mocks.createBackup.mockResolvedValue({})
    mocks.runBackup.mockResolvedValue(undefined)
    mocks.deleteBackup.mockResolvedValue(undefined)
  })

  // SKIPPED FOR NOW
  it.skip('renders backup jobs with destination and last-run status', async () => {
    const Backups = await loadBackupsPage()
    render(<Backups />, { route: '/kopie' })

    const backupCard = await screen.findByTestId('backup-card-nightly-docs')
    expect(backupCard).toHaveTextContent('Nightly documents')
    expect(backupCard).toHaveTextContent('Documents')
    expect(backupCard).toHaveTextContent('Storage node')
    expect(screen.getByTestId('backup-status-nightly-docs')).toBeInTheDocument()
  })

  // SKIPPED FOR NOW
  it.skip('shows progress and disables actions while a backup is running', async () => {
    const Backups = await loadBackupsPage()
    mocks.listBackups.mockResolvedValue([{ ...job, running: true, progress: 0.4 }])
    render(<Backups />)

    expect(await screen.findByTestId('backup-status-nightly-docs')).toHaveTextContent('40%')
    expect(screen.getByTestId('backup-run-nightly-docs')).toBeDisabled()
    expect(screen.getByTestId('backup-delete-nightly-docs')).toBeDisabled()
  })

  // SKIPPED FOR NOW
  it.skip('shows an empty state when no backup jobs exist', async () => {
    const Backups = await loadBackupsPage()
    mocks.listBackups.mockResolvedValue([])
    render(<Backups />)

    expect(await screen.findByTestId('backups-empty')).toBeInTheDocument()
  })

  // SKIPPED FOR NOW
  it.skip('shows an error when backup jobs cannot be loaded', async () => {
    const Backups = await loadBackupsPage()
    mocks.listBackups.mockRejectedValue(new Error('Could not load backups'))
    render(<Backups />)

    expect(await screen.findByTestId('backups-error')).toHaveTextContent('Could not load backups')
  })

  // SKIPPED FOR NOW
  it.skip('creates a backup with the selected share, destination, and schedule', async () => {
    const Backups = await loadBackupsPage()
    const user = userEvent.setup()
    render(<Backups />)

    await user.click(await screen.findByTestId('backup-create-open'))
    fireEvent.change(screen.getByTestId('backup-name'), { target: { value: 'Weekly offsite' } })
    await user.click(screen.getByTestId('backup-share-documents'))
    await user.click(screen.getByTestId('backup-destination'))
    await user.click(screen.getByTestId('backup-destination-storage-1'))
    await user.click(screen.getByTestId('backup-schedule'))
    await user.click(screen.getByTestId('backup-schedule-manual'))
    await user.click(screen.getByTestId('backup-create-submit'))

    await waitFor(() => {
      expect(mocks.createBackup).toHaveBeenCalledWith({
        name: 'Weekly offsite',
        shareIds: ['documents'],
        destination: 'storage-1',
        schedule: null,
      })
    })
    await waitFor(() => expect(mocks.listBackups).toHaveBeenCalledTimes(2))
  })

  // SKIPPED FOR NOW
  it.skip('runs a backup and refreshes backup and cluster data', async () => {
    const Backups = await loadBackupsPage()
    const user = userEvent.setup()
    render(<Backups />)

    await user.click(await screen.findByTestId('backup-run-nightly-docs'))

    await waitFor(() => expect(mocks.runBackup).toHaveBeenCalledWith('nightly-docs'))
    await waitFor(() => expect(mocks.listBackups).toHaveBeenCalledTimes(2))
    expect(reloadCluster).toHaveBeenCalledTimes(1)
  })

  // SKIPPED FOR NOW
  it.skip('deletes a backup after confirmation and refreshes the data', async () => {
    const Backups = await loadBackupsPage()
    const user = userEvent.setup()
    render(<Backups />)

    await user.click(await screen.findByTestId('backup-delete-nightly-docs'))
    await user.click(screen.getByTestId('backup-delete-confirm-nightly-docs'))

    await waitFor(() => expect(mocks.deleteBackup).toHaveBeenCalledWith('nightly-docs'))
    await waitFor(() => expect(mocks.listBackups).toHaveBeenCalledTimes(2))
    expect(reloadCluster).toHaveBeenCalledTimes(1)
  })
})
