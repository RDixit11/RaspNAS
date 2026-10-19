import { useLocation } from 'react-router-dom'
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
      nodes: { online: 2, total: 3, items: [] },
      pool: { usedBytes: 0, capacityBytes: 0, onlineCapacityBytes: 0 },
      shares: { accessible: 0, total: 0 },
      alerts: [
        { level: 'warning', kind: 'node', message: 'Alert węzła testowego' },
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
  })

})