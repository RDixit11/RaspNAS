import { fireEvent, render, screen, waitFor } from 'test-utils'
import { useLocation } from 'react-router-dom'
import { within } from '@testing-library/react'
import { useAuth } from '@/hooks/useAuth'
import Overview from '@/pages/Overview'
import { getMyShares } from '@/services/storage'

jest.mock('@/hooks/useAuth', () => ({
  useAuth: jest.fn(),
}))

jest.mock('@/services/storage', () => ({
  getMyShares: jest.fn(),
}))

function CurrentRoute() {
  const { pathname } = useLocation()
  return <span data-testid="current-route">{pathname}</span>
}

function renderWithRoute(ui = <Overview />) {
  return render(
    <>
      {ui}
      <CurrentRoute />
    </>,
  )
}

const shares = [
  {
    name: 'Documents',
    access: 'write',
    contents: [{ name: 'report.txt', type: 'file', size: 1024 * 1024 }],
  },
  {
    name: 'Archive',
    access: 'read',
    contents: [],
  },
]

describe('Overview', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    useAuth.mockReturnValue({ user: { username: 'admin' }, isAdmin: true })
    getMyShares.mockResolvedValue(shares)
  })

  it('renders the current overview with share summary and quick access', async () => {
    render(<Overview />)

    expect(screen.getByRole('heading', { name: 'Cześć, admin!' })).toBeInTheDocument()
    expect(await screen.findByTestId('shares-component')).toHaveTextContent('2')
    expect(screen.getByTestId('writable-component')).toHaveTextContent('1')
    expect(screen.getByTestId('storage-component')).toHaveTextContent('1 MB')
    expect(screen.getByTestId('fast-access-component')).toBeInTheDocument()
    expect(screen.getByTestId('folder-Documents')).toBeInTheDocument()
  })

  it('renders the overview for a regular user', async () => {
    useAuth.mockReturnValue({ user: { username: 'alice' }, isAdmin: false })

    render(<Overview />)

    expect(screen.getByRole('heading', { name: 'Cześć, alice!' })).toBeInTheDocument()
    expect(await screen.findByTestId('shares-component')).toHaveTextContent('2')
    expect(screen.getByTestId('fast-access-component')).toBeInTheDocument()
  })

  it.skip('navigates to nodes when the node summary is available', async () => {
    renderWithRoute()

    fireEvent.click(await screen.findByTestId('status-component'))

    await waitFor(() => {
      expect(screen.getByTestId('current-route')).toHaveTextContent('/wezly')
    })
  })

  it.skip('shows node counts and status when cluster data is available', async () => {
    render(<Overview />)

    const nodesComponent = await screen.findByTestId('status-component')
    expect(nodesComponent).toHaveTextContent('2 / 3')
    expect(nodesComponent).toHaveTextContent(': 1')
    expect(screen.getByTestId('node-0')).toBeInTheDocument()
    expect(screen.getByTestId('node-1')).toBeInTheDocument()
    expect(screen.getByTestId('node-2')).toBeInTheDocument()
  })

  it('shows total storage usage calculated from share contents', async () => {
    render(<Overview />)

    const storageComponent = await screen.findByTestId('storage-component')
    expect(storageComponent).toHaveTextContent('1 MB')
    expect(storageComponent).toHaveTextContent('Łącznie we wszystkich Twoich udziałach')
  })

  it('navigates to files when the shares summary is clicked', async () => {
    renderWithRoute()

    fireEvent.click(await screen.findByTestId('shares-component'))

    await waitFor(() => {
      expect(screen.getByTestId('current-route')).toHaveTextContent('/pliki')
    })
  })

  it('shows the number of accessible shares', async () => {
    render(<Overview />)

    expect(await screen.findByTestId('shares-component')).toHaveTextContent('2')
  })

  it.skip('shows alert totals and severity when cluster alerts are available', async () => {
    render(<Overview />)

    expect(await screen.findByTestId('alerts-component')).toHaveTextContent('2')
    expect(screen.getByTestId('error-info')).toHaveTextContent('1')
    expect(screen.getByTestId('warning-info')).toHaveTextContent('1')
  })

  it.skip('opens node details from an alert when cluster alerts are available', async () => {
    renderWithRoute()

    const detailsLink = within(await screen.findByTestId('alert-0')).getByRole('link')
    expect(detailsLink).toHaveAttribute('href', '/wezly/node-1')

    fireEvent.click(detailsLink)

    await waitFor(() => {
      expect(screen.getByTestId('current-route')).toHaveTextContent('/wezly/node-1')
    })
  })

  it('opens a share from the quick-access list', async () => {
    getMyShares.mockResolvedValue([
      { name: 'Folder testowy', access: 'read', contents: [] },
    ])

    renderWithRoute()

    const folderLink = await screen.findByTestId('folder-Folder testowy')
    expect(folderLink).toHaveAttribute('href', '/pliki/Folder%20testowy')
    fireEvent.click(folderLink)

    await waitFor(() => {
      expect(screen.getByTestId('current-route')).toHaveTextContent('/pliki/Folder%20testowy')
    })
  })

  it.skip('navigates to the event log when recent events are available', async () => {
    renderWithRoute()

    const eventComponent = await screen.findByTestId('recent-events-component')
    fireEvent.click(within(eventComponent).getByRole('link'))

    expect(screen.getByTestId('current-route')).toHaveTextContent('/dziennik')
  })
})
