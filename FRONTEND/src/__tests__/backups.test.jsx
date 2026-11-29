import userEvent from '@testing-library/user-event'
import { fireEvent, render, screen, waitFor } from 'test-utils'
import { useCluster } from '@/hooks/useCluster'
import Backups from '@/pages/admin/Backups'
import { createBackup, deleteBackup, listBackups, runBackup } from '@/services/backups'
import { listShares } from '@/services/shares'

jest.mock('@/hooks/useCluster', () => ({
  useCluster: jest.fn(),
}))

jest.mock('@/services/backups', () => ({
  createBackup: jest.fn(),
  deleteBackup: jest.fn(),
  listBackups: jest.fn(),
  runBackup: jest.fn(),
}))

jest.mock('@/services/shares', () => ({
  listShares: jest.fn(),
}))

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
    useCluster.mockReturnValue({
      data: { nodes: { items: [node] } },
      reload: reloadCluster,
    })
    listBackups.mockResolvedValue([job])
    listShares.mockResolvedValue([share])
    createBackup.mockResolvedValue({})
    runBackup.mockResolvedValue(undefined)
    deleteBackup.mockResolvedValue(undefined)
  })

  it('renders backup jobs with destination and last-run status', async () => {
    render(<Backups />, { route: '/kopie' })

    const backupCard = await screen.findByTestId('backup-card-nightly-docs')
    expect(backupCard).toHaveTextContent('Nightly documents')
    expect(backupCard).toHaveTextContent('Documents')
    expect(backupCard).toHaveTextContent('Storage node')
    expect(screen.getByTestId('backup-status-nightly-docs')).toBeInTheDocument()
  })

  it('shows progress and disables actions while a backup is running', async () => {
    listBackups.mockResolvedValue([{ ...job, running: true, progress: 0.4 }])
    render(<Backups />)

    expect(await screen.findByTestId('backup-status-nightly-docs')).toHaveTextContent('40%')
    expect(screen.getByTestId('backup-run-nightly-docs')).toBeDisabled()
    expect(screen.getByTestId('backup-delete-nightly-docs')).toBeDisabled()
  })

  it('shows an empty state when no backup jobs exist', async () => {
    listBackups.mockResolvedValue([])
    render(<Backups />)

    expect(await screen.findByTestId('backups-empty')).toBeInTheDocument()
  })

  it('shows an error when backup jobs cannot be loaded', async () => {
    listBackups.mockRejectedValue(new Error('Could not load backups'))
    render(<Backups />)

    expect(await screen.findByTestId('backups-error')).toHaveTextContent('Could not load backups')
  })

  it('creates a backup with the selected share, destination, and schedule', async () => {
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
      expect(createBackup).toHaveBeenCalledWith({
        name: 'Weekly offsite',
        shareIds: ['documents'],
        destination: 'storage-1',
        schedule: null,
      })
    })
    await waitFor(() => expect(listBackups).toHaveBeenCalledTimes(2))
  })

  it('runs a backup and refreshes backup and cluster data', async () => {
    const user = userEvent.setup()
    render(<Backups />)

    await user.click(await screen.findByTestId('backup-run-nightly-docs'))

    await waitFor(() => expect(runBackup).toHaveBeenCalledWith('nightly-docs'))
    await waitFor(() => expect(listBackups).toHaveBeenCalledTimes(2))
    expect(reloadCluster).toHaveBeenCalledTimes(1)
  })

  it('deletes a backup after confirmation and refreshes the data', async () => {
    const user = userEvent.setup()
    render(<Backups />)

    await user.click(await screen.findByTestId('backup-delete-nightly-docs'))
    await user.click(screen.getByTestId('backup-delete-confirm-nightly-docs'))

    await waitFor(() => expect(deleteBackup).toHaveBeenCalledWith('nightly-docs'))
    await waitFor(() => expect(listBackups).toHaveBeenCalledTimes(2))
    expect(reloadCluster).toHaveBeenCalledTimes(1)
  })
})
