import { api } from '@/services/api'

export const listShares = () =>
  api('/admin/getallshares').then(({ shares }) => Object.entries(shares).map(([name, share]) => ({ name, ...share })))

export const createShare = ({ name, directory, description }) =>
  api('/admin/shareadd', {
    method: 'POST',
    body: { name, ...(directory && { directory }), ...(description && { config: { comment: description } }) },
  })

export const updateShare = (name, config) => api('/admin/sharemod', { method: 'POST', body: { name, config } })

export const deleteShare = (name) => api('/admin/sharedel', { method: 'POST', body: { name } })
