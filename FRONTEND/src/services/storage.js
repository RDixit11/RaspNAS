import { apiPath } from '@/lib/paths'
import { api, apiBlob, apiUpload } from '@/services/api'

export const getMyShares = () => api('/storage/getmydisk').then((data) => data.shares)

export const makeDir = (share, path) => api('/storage/mkdir', { method: 'POST', body: { share, path: apiPath(path) } })

export function uploadFile(share, path, file, onProgress) {
  const form = new FormData()
  form.append('share', share)
  form.append('path', apiPath(path))
  form.append('file', file)
  return apiUpload('/storage/put', form, onProgress)
}

export const downloadFile = (share, path) => apiBlob('/storage/get', { share, path: apiPath(path) })
