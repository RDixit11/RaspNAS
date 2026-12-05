import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

export { fireEvent, screen, waitFor } from '@testing-library/react'

export function render(ui, { route = '/', ...options } = {}) {
  const Wrapper = ({ children }) => <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
  return rtlRender(ui, { wrapper: Wrapper, ...options })
}
