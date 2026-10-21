import { useLocation } from 'react-router-dom'
import { within } from '@testing-library/react'
import { ClusterContext } from '@/context/clusterContext'
import { useAuth } from '@/hooks/useAuth'
import Overview from '@/pages/Overview'
import { listShares } from '@/services/shares'
import { fireEvent, render, screen, waitFor } from 'test-utils'

jest.mock('@/hooks/useAuth', () => ({
  useAuth: jest.fn(),
}))

jest.mock('@/services/shares', () => ({
  listShares: jest.fn().mockResolvedValue([]),
}))

function CurrentRoute() {
  const { pathname } = useLocation()
  return <span data-testid="current-route">{pathname}</span>
}

const cluster = {
      name: 'Test NAS',
      coordinator: { name: 'Coordinator', ip: '192.168.1.1' },
      nodes: {
        online: 2,
        total: 3,
        items: [
          { id: 0, name: 'Node 1', online: true },
          { id: 1, name: 'Node 2', online: true },
          { id: 2, name: 'Node 3', online: false },
        ],
      },
      pool: { usedBytes: 1048576, capacityBytes: 4194304, onlineCapacityBytes: 0 },
      shares: { accessible: 5, total: 5 },
      alerts: [
        { level: 'warning', kind: 'node', nodeId: 'node-1', message: 'Alert węzła testowego' },
        { level: 'error', kind: 'disk', message: 'Alert dysku testowego' }
    ],
      recentEvents: [{ level: 'info', kind: 'node', message: 'Zdarzenie testowe' }],
    }

describe('Overview', () => {
  beforeEach(() => {
    useAuth.mockReturnValue({ user: { username: 'admin' }, isAdmin: true })
    listShares.mockResolvedValue([])
  })

  it('renders the overview page', async () => {

    render(
      <ClusterContext.Provider value={{ data: cluster, error: null, loading: false, reload: jest.fn() }}>
        <Overview />
      </ClusterContext.Provider>,
    )

    expect(screen.getByTestId('status-component')).toBeInTheDocument()
    expect(screen.getByTestId('storage-component')).toBeInTheDocument()
    expect(screen.getByTestId('shares-component')).toBeInTheDocument()
    expect(screen.getByTestId('alerts-component')).toBeInTheDocument()
    expect(screen.getByTestId('alert-0')).toBeInTheDocument()
    expect(screen.getByTestId('alert-1')).toBeInTheDocument()
    expect(screen.getByTestId('fast-access-component')).toBeInTheDocument()
    expect(screen.getByTestId('recent-events-component')).toBeInTheDocument()

  })

  it('renders the overview page without admin privileges', async () => {
    useAuth.mockReturnValue({ user: { username: 'user' }, isAdmin: false })

    render(
      <ClusterContext.Provider value={{ data: cluster, error: null, loading: false, reload: jest.fn() }}>
        <Overview />
      </ClusterContext.Provider>,
    )

    expect(screen.getByTestId('status-component')).toBeInTheDocument()
    expect(screen.getByTestId('storage-component')).toBeInTheDocument()
    expect(screen.getByTestId('shares-component')).toBeInTheDocument()
    expect(screen.getByTestId('alerts-component')).toBeInTheDocument()
    expect(screen.getByTestId('alert-0')).toBeInTheDocument()
    expect(screen.getByTestId('alert-1')).toBeInTheDocument()
    expect(screen.queryByTestId('fast-access-component')).toBeInTheDocument()
    expect(screen.queryByTestId('recent-events-component')).not.toBeInTheDocument()
  })

  it('changes route when nodes component is clicked', async () => {

    render(
      <>
        <ClusterContext.Provider value={{ data: cluster, error: null, loading: false, reload: jest.fn() }}>
          <Overview />
        </ClusterContext.Provider>
        <CurrentRoute />
      </>,
    )

    const nodesComponent = screen.getByTestId('status-component')
    expect(nodesComponent).toBeInTheDocument()

    fireEvent.click(nodesComponent)

    await waitFor(() => {
      expect(screen.getByTestId('current-route')).toHaveTextContent('/wezly')
    })
  })

  it('shows the nodes number and status correctly', async () => {

    render(
      <ClusterContext.Provider value={{ data: cluster, error: null, loading: false, reload: jest.fn() }}>
        <Overview />
      </ClusterContext.Provider>,
    )

    

    const nodesComponent = screen.getByTestId('status-component')
    expect(nodesComponent).toHaveTextContent('2 / 3')
    expect(nodesComponent).toHaveTextContent(': 1')
    expect(screen.getByTestId('node-0')).toBeInTheDocument()
    expect(screen.getByTestId('node-1')).toBeInTheDocument()
    expect(screen.getByTestId('node-2')).toBeInTheDocument()
    expect(screen.getByTestId('node-0')).toHaveClass('bg-emerald-500')
    expect(screen.getByTestId('node-1')).toHaveClass('bg-emerald-500')
    expect(screen.getByTestId('node-2')).toHaveClass('bg-neutral-400 dark:bg-neutral-500')
  })

  it('shows the storage usage correctly', async () => {
    render(
      <ClusterContext.Provider value={{ data: cluster, error: null, loading: false, reload: jest.fn() }}>
        <Overview />
      </ClusterContext.Provider>,
    )

    const storageComponent = screen.getByTestId('storage-component')
    expect(storageComponent).toHaveTextContent('1 MB')
    expect(storageComponent).toHaveTextContent('4 MB')
    
  })

  it('changes route when shares component is clicked', async () => {
    render(
      <>
        <ClusterContext.Provider value={{ data: cluster, error: null, loading: false, reload: jest.fn() }}>
          <Overview />
        </ClusterContext.Provider>
        <CurrentRoute />
      </>,
    )
    const sharesComponent = screen.getByTestId('shares-component')
    expect(sharesComponent).toBeInTheDocument()

    fireEvent.click(sharesComponent)

    await waitFor(() => {
      expect(screen.getByTestId('current-route')).toHaveTextContent('/pliki')
    })
  })

  it('shows correct number of shares', async () => {
    render(
      <ClusterContext.Provider value={{ data: cluster, error: null, loading: false, reload: jest.fn() }}>
          <Overview />
      </ClusterContext.Provider>
    )
    expect(screen.getByTestId('shares-component')).toHaveTextContent('5')
  })

  it('shows correct number of alerts and alert types', async () => {
    render(
      <ClusterContext.Provider value={{ data: cluster, error: null, loading: false, reload: jest.fn() }}>
          <Overview />
      </ClusterContext.Provider>
    )

    expect(screen.getByTestId('alerts-component')).toHaveTextContent('2')
    expect(screen.getByTestId('error-info')).toHaveTextContent('1')
    expect(screen.getByTestId('warning-info')).toHaveTextContent('1')
  })


  it('opens the node details from an alert', async () => {
    render(
      <>
        <ClusterContext.Provider value={{ data: cluster, error: null, loading: false, reload: jest.fn() }}>
          <Overview />
        </ClusterContext.Provider>
        <CurrentRoute />
      </>,
    )

    const detailsLink = within(screen.getByTestId('alert-0')).getByRole('link')
    expect(detailsLink).toHaveAttribute('href', '/wezly/node-1')

    fireEvent.click(detailsLink)

    await waitFor(() => {
      expect(screen.getByTestId('current-route')).toHaveTextContent('/wezly/node-1')
    })
  })

  it('opens a share from the fast access component', async () => {
    listShares.mockResolvedValue([{ id: 'share-1', name: 'Folder testowy', access: 'read' }])

    render(
      <>
        <ClusterContext.Provider value={{ data: cluster, error: null, loading: false, reload: jest.fn() }}>
          <Overview />
        </ClusterContext.Provider>
        <CurrentRoute />
      </>,
    )

    const folderLink = await waitFor(() => screen.getByTestId('folder-share-1'))
    fireEvent.click(folderLink)
    await waitFor(() => {
      expect(screen.getByTestId('current-route')).toHaveTextContent('/pliki/share-1')
    })
  })

  it('changes route to /dziennik when button is clicked on recent events component button', async () => {
    render(
      <>
        <ClusterContext.Provider value={{ data: cluster, error: null, loading: false, reload: jest.fn() }}>
          <Overview />
        </ClusterContext.Provider>
        <CurrentRoute />
      </>,
    )

    const eventComponent = screen.getByTestId('recent-events-component')

    await waitFor(() => {
      fireEvent.click(within(eventComponent).getByRole('link'))
    })

    expect(screen.getByTestId('current-route')).toHaveTextContent('/dziennik')
  })
})