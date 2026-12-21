import userEvent from '@testing-library/user-event'
import { fireEvent, render, screen, waitFor } from 'test-utils'

const listLogs = jest.fn()

async function loadLogsPage() {
  jest.doMock('@/services/logs', () => ({ listLogs }), { virtual: true })
  return (await import('@/pages/admin/Logs')).default
}

const events = [
  {
    id: 'login-alice',
    time: '2026-01-03T12:00:00Z',
    category: 'auth',
    level: 'info',
    message: 'Successful login',
    username: 'alice',
    ip: '192.0.2.10',
  },
  {
    id: 'file-backup',
    time: '2026-01-02T12:00:00Z',
    category: 'files',
    level: 'warning',
    message: 'Failed to create a backup',
    username: 'bob',
    ip: '192.0.2.20',
  },
  {
    id: 'node-error',
    time: '2026-01-01T12:00:00Z',
    category: 'nodes',
    level: 'error',
    message: 'Node is unavailable',
    username: '',
    ip: '192.0.2.30',
  },
]

describe('Logs', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    listLogs.mockImplementation(({ level, category, q }) => {
      const matchingEvents = events.filter((event) => {
        const matchesQuery =
          !q || [event.message, event.username, event.ip].some((value) => value.toLowerCase().includes(q.toLowerCase()))
        return matchesQuery && (!level || event.level === level) && (!category || event.category === category)
      })

      return Promise.resolve({ items: matchingEvents, total: matchingEvents.length })
    })
  })

  it.skip('renders the event log and fetches the first page without filters', async () => {
    const Logs = await loadLogsPage()
    render(<Logs />, { route: '/dziennik' })

    expect(await screen.findByTestId('log-message-login-alice')).toHaveTextContent('Successful login')
    expect(screen.getByTestId('log-message-file-backup')).toHaveTextContent('Failed to create a backup')
    expect(screen.getByTestId('log-message-node-error')).toHaveTextContent('Node is unavailable')
    expect(listLogs).toHaveBeenCalledWith({ level: '', category: '', q: '', page: 1, pageSize: 25 })
  })

  it.skip.each([
    ['message', 'backup', 'log-entry-file-backup'],
    ['username', 'alice', 'log-entry-login-alice'],
    ['IP address', '192.0.2.30', 'log-entry-node-error'],
  ])('searches by %s through the search bar', async (_field, query, matchingEventId) => {
    const Logs = await loadLogsPage()
    render(<Logs />)
    await screen.findByTestId('log-message-login-alice')

    fireEvent.change(screen.getByTestId('logs-search'), {
      target: { value: `  ${query}  ` },
    })

    await waitFor(() => {
      expect(listLogs).toHaveBeenLastCalledWith({ level: '', category: '', q: query, page: 1, pageSize: 25 })
    })
    expect(await screen.findByTestId(matchingEventId)).toBeInTheDocument()
    for (const event of events) {
      if (`log-entry-${event.id}` !== matchingEventId) {
        expect(screen.queryByTestId(`log-entry-${event.id}`)).not.toBeInTheDocument()
      }
    }
  })

  it.skip('filters events by level', async () => {
    const Logs = await loadLogsPage()
    const user = userEvent.setup()
    render(<Logs />)
    await screen.findByTestId('log-message-login-alice')

    await user.click(screen.getByTestId('logs-level-filter'))
    await user.click(screen.getByTestId('logs-level-option-error'))

    await waitFor(() => {
      expect(listLogs).toHaveBeenLastCalledWith({ level: 'error', category: '', q: '', page: 1, pageSize: 25 })
    })
    expect(await screen.findByTestId('log-entry-node-error')).toBeInTheDocument()
    expect(screen.queryByTestId('log-entry-login-alice')).not.toBeInTheDocument()
    expect(screen.queryByTestId('log-entry-file-backup')).not.toBeInTheDocument()
  })

  it.skip('filters events by category', async () => {
    const Logs = await loadLogsPage()
    const user = userEvent.setup()
    render(<Logs />)
    await screen.findByTestId('log-message-login-alice')

    await user.click(screen.getByTestId('logs-category-filter'))
    await user.click(screen.getByTestId('logs-category-option-files'))

    await waitFor(() => {
      expect(listLogs).toHaveBeenLastCalledWith({ level: '', category: 'files', q: '', page: 1, pageSize: 25 })
    })
    expect(await screen.findByTestId('log-entry-file-backup')).toBeInTheDocument()
    expect(screen.queryByTestId('log-entry-login-alice')).not.toBeInTheDocument()
    expect(screen.queryByTestId('log-entry-node-error')).not.toBeInTheDocument()
  })

  it.skip('applies the selected level and category together', async () => {
    const Logs = await loadLogsPage()
    const user = userEvent.setup()
    render(<Logs />)
    await screen.findByTestId('log-message-login-alice')

    await user.click(screen.getByTestId('logs-level-filter'))
    await user.click(screen.getByTestId('logs-level-option-warning'))
    await user.click(screen.getByTestId('logs-category-filter'))
    await user.click(screen.getByTestId('logs-category-option-files'))

    await waitFor(() => {
      expect(listLogs).toHaveBeenLastCalledWith({ level: 'warning', category: 'files', q: '', page: 1, pageSize: 25 })
    })
    expect(await screen.findByTestId('log-entry-file-backup')).toBeInTheDocument()
    expect(screen.queryByTestId('log-entry-login-alice')).not.toBeInTheDocument()
    expect(screen.queryByTestId('log-entry-node-error')).not.toBeInTheDocument()
  })
})
