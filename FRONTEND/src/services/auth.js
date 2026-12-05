import { api, ApiError } from '@/services/api'

async function detectRole(username) {
  try {
    const { users } = await api('/admin/getusers')
    const me = users.find((user) => user.username === username)
    return { id: me?.id ?? null, username, role: 'admin' }
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) return { id: null, username, role: 'user' }
    throw error
  }
}

// → zalogowany użytkownik { id, username, role }; sesja w ciasteczku HttpOnly
export async function login(username, password) {
  const name = username.trim()
  await api('/auth/login', { method: 'POST', body: { username: name, password } })
  return detectRole(name)
}

export const logout = () => api('/auth/logout')
