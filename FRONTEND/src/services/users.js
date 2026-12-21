import { api } from '@/services/api'

const toUser = ({ id, username, email, isAdmin }) => ({ id, username, email, role: isAdmin ? 'admin' : 'user' })

export const listUsers = () => api('/admin/getusers').then((data) => data.users.map(toUser))

export const createUser = ({ username, password, email, role }) =>
  api('/admin/useradd', {
    method: 'POST',
    body: { username, password, isAdmin: role === 'admin', ...(email && { email }) },
  })

export function updateUser(id, { role, password, email }) {
  const body = { id }
  if (role) body.isAdmin = role === 'admin'
  if (password) body.password = password
  if (email !== undefined) body.email = email
  return api('/admin/usermod', { method: 'POST', body })
}

export const deleteUser = (id) => api('/admin/userdel', { method: 'POST', body: { id } })

export const kickUser = (id) => api('/admin/kickuser', { method: 'POST', body: { id } })
