import { act } from '@testing-library/react'
import { useLocation } from 'react-router-dom'
import { fireEvent, render, screen, waitFor } from 'test-utils'

const mocks = {
  useCluster: jest.fn(),
  addNode: jest.fn(),
  approveJoinRequest: jest.fn(),
  listJoinRequests: jest.fn(),
  listNodes: jest.fn(),
  rejectJoinRequest: jest.fn(),
  simulateJoinRequest: jest.fn(),
}

async function loadNodesPage() {
  jest.doMock('@/hooks/useCluster', () => ({ useCluster: mocks.useCluster }), { virtual: true })
  jest.doMock(
    '@/services/cluster',
    () => ({
      addNode: mocks.addNode,
      approveJoinRequest: mocks.approveJoinRequest,
      listJoinRequests: mocks.listJoinRequests,
      listNodes: mocks.listNodes,
      rejectJoinRequest: mocks.rejectJoinRequest,
      simulateJoinRequest: mocks.simulateJoinRequest,
    }),
    { virtual: true },
  )

  return (await import('@/pages/admin/Nodes')).default
}

function CurrentRoute() {
  const { pathname } = useLocation()
  return <span data-testid="current-route">{pathname}</span>
}

async function renderNodes(Nodes, ui = <Nodes />) {
  let result
  await act(async () => {
    result = render(ui, { route: '/wezly' })
    await Promise.resolve()
  })
  return result
}

const coordinator = {
  id: 'coordinator',
  name: 'Coordinator',
  role: 'coordinator',
  ip: '192.168.1.1',
  model: 'Raspberry Pi 5',
  status: 'online',
  online: true,
  statusSeconds: 3660,
  cpuCores: 4,
  ramBytes: 4 * 1024 ** 3,
  usedBytes: 1024 ** 3,
  capacityBytes: 4 * 1024 ** 3,
  metrics: { cpuPercent: 24, ramUsedBytes: 1024 ** 3, temperatureC: 52 },
  disks: [{ id: 'disk-1', bay: 1, state: 'ok', model: 'Disk 1' }],
}

const offlineNode = {
  id: 'node-offline',
  name: 'Storage node',
  role: 'storage',
  ip: '192.168.1.20',
  model: 'Raspberry Pi 4',
  status: 'offline',
  online: false,
  statusSeconds: 120,
  cpuCores: 4,
  ramBytes: 2 * 1024 ** 3,
  usedBytes: 0,
  capacityBytes: 0,
  metrics: null,
  disks: [],
}

const joinRequest = {
  id: 'request-1',
  hostname: 'nas-new',
  ip: '192.168.1.30',
  model: 'Raspberry Pi 5',
  bays: 2,
  requestedAt: new Date().toISOString(),
  simulatedCode: 'ABC-123',
}

const joinedNode = {
  ...offlineNode,
  id: 'node-new',
  name: 'nas-new',
  capacityBytes: 4096,
}

describe('Nodes', () => {
  const reloadCluster = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    mocks.listNodes.mockResolvedValue([coordinator, offlineNode])
    mocks.listJoinRequests.mockResolvedValue([])
    mocks.addNode.mockResolvedValue(joinedNode)
    mocks.approveJoinRequest.mockResolvedValue(joinedNode)
    mocks.rejectJoinRequest.mockResolvedValue(undefined)
    mocks.simulateJoinRequest.mockResolvedValue(joinRequest)
    mocks.useCluster.mockReturnValue({
      data: { simulation: true, coordinator: { name: 'Coordinator', ip: '192.168.1.1' } },
      reload: reloadCluster,
    })
  })

  it.skip('renders node cards and navigates to a node detail page', async () => {
    const Nodes = await loadNodesPage()
    await renderNodes(
      Nodes,
      <>
        <Nodes />
        <CurrentRoute />
      </>,
    )

    const coordinatorLink = await screen.findByRole('link', { name: /Coordinator/ })
    expect(coordinatorLink).toHaveAttribute('href', '/wezly/coordinator')
    expect(coordinatorLink).toHaveTextContent('Działa')
    expect(coordinatorLink).toHaveTextContent('Procesor')
    expect(coordinatorLink).toHaveTextContent('24%')
    expect(coordinatorLink).toHaveTextContent('1. Sprawny')

    fireEvent.click(await screen.findByRole('link', { name: /Storage node/ }))
    await waitFor(() => {
      expect(screen.getByTestId('current-route')).toHaveTextContent('/wezly/node-offline')
    })
  })

  it.skip('shows the unavailable status for a node without metrics', async () => {
    const Nodes = await loadNodesPage()
    await renderNodes(Nodes)

    const nodeLink = await screen.findByRole('link', { name: /Storage node/ })
    expect(nodeLink).toHaveTextContent('Nie odpowiada')
    expect(nodeLink).toHaveTextContent('Agent nie odpowiada od')
    expect(nodeLink).not.toHaveTextContent('Procesor')
  })

  it.skip('adds a node and shows the success message', async () => {
    const Nodes = await loadNodesPage()
    mocks.addNode.mockResolvedValueOnce({ ...joinedNode, name: 'NAS shelf' })
    await renderNodes(Nodes)

    await screen.findByRole('link', { name: /Coordinator/ })
    fireEvent.click(screen.getByRole('button', { name: 'Dodaj węzeł' }))
    fireEvent.change(screen.getByLabelText('Adres IP'), { target: { value: '192.168.1.21' } })
    fireEvent.change(screen.getByLabelText('Nazwa (opcjonalnie)'), { target: { value: 'NAS shelf' } })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Dodaj węzeł' }))
      await mocks.addNode.mock.results[0].value
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    await waitFor(() => {
      expect(mocks.addNode).toHaveBeenCalledWith({ ip: '192.168.1.21', name: 'NAS shelf' })
      expect(screen.getByRole('alert')).toHaveTextContent('Węzeł NAS shelf dołączył do klastra')
    })
    expect(reloadCluster).toHaveBeenCalled()
  })

  it.skip('simulates a join request when simulation is enabled', async () => {
    const Nodes = await loadNodesPage()
    await renderNodes(Nodes)

    await screen.findByRole('link', { name: /Coordinator/ })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Symuluj zgłoszenie' }))
      await mocks.simulateJoinRequest.mock.results[0].value
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    await waitFor(() => expect(mocks.simulateJoinRequest).toHaveBeenCalledTimes(1))
  })

  it.skip('approves a new node join request with its pairing code', async () => {
    const Nodes = await loadNodesPage()
    mocks.listJoinRequests.mockResolvedValue([joinRequest])

    await renderNodes(Nodes)

    expect(await screen.findByText('nas-new')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Zatwierdź' }))
    fireEvent.change(screen.getByLabelText('Kod parowania'), { target: { value: 'ABC-123' } })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Dołącz węzeł' }))
      await mocks.approveJoinRequest.mock.results[0].value
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    await waitFor(() => {
      expect(mocks.approveJoinRequest).toHaveBeenCalledWith('request-1', 'ABC-123')
      expect(screen.getByText('Węzeł nas-new dołączył do klastra')).toBeInTheDocument()
    })
  })

  it.skip('rejects a pending join request after confirmation', async () => {
    const Nodes = await loadNodesPage()
    mocks.listJoinRequests.mockResolvedValue([joinRequest])

    await renderNodes(Nodes)

    expect(await screen.findByText('nas-new')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Odrzuć nas-new' }))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Odrzuć', exact: true }))
      await mocks.rejectJoinRequest.mock.results[0].value
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    await waitFor(() => expect(mocks.rejectJoinRequest).toHaveBeenCalledWith('request-1'))
  })

  it.skip('shows a loading indicator while nodes are being loaded', async () => {
    const Nodes = await loadNodesPage()
    mocks.listNodes.mockReturnValue(new Promise(() => {}))

    await renderNodes(Nodes)

    expect(screen.getByRole('status')).toBeInTheDocument()
  })
})
