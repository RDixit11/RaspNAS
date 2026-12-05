import { api } from '@/services/api'

export const listGroups = () => api('/admin/getgroups').then((data) => data.groups)

export const createGroup = (name) => api('/admin/grpadd', { method: 'POST', body: { name } })

export const deleteGroup = (name) => api('/admin/grpdel', { method: 'POST', body: { name } })

export const changeMembers = (name, addUsers, removeUsers) =>
  api('/admin/grpmod', { method: 'POST', body: { name, addUsers, removeUsers } })
