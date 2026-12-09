export const GROUP_PREFIX = 'smb_group_'

export const groupLabel = (name) => (name.startsWith(GROUP_PREFIX) ? name.slice(GROUP_PREFIX.length) : name)

export const parseList = (value = '') =>
  value
    .split(/[\s,]+/)
    .map((token) => token.replace(/^["']|["']$/g, ''))
    .filter(Boolean)

export const formatList = (tokens) => tokens.join(' ')

const YES = ['yes', 'true', '1']

function isWritable(config = {}) {
  const writable = config.writable ?? config.writeable
  if (writable !== undefined) return YES.includes(writable.trim().toLowerCase())
  return !YES.includes((config['read only'] ?? 'yes').trim().toLowerCase())
}

export function permissionsFromShare(share) {
  const write = new Set(parseList(share.writeUsers))
  const read = new Set(parseList(share.readUsers))
  const writable = isWritable(share.config)
  return Object.fromEntries(
    parseList(share.validUsers).map((token) => [token, write.has(token) || (writable && !read.has(token)) ? 'write' : 'read']),
  )
}

export function configFromPermissions(permissions) {
  const tokens = Object.keys(permissions)
  return {
    'valid users': formatList(tokens),
    'read list': '',
    'write list': formatList(tokens.filter((token) => permissions[token] === 'write')),
    'read only': 'yes',
  }
}

export const describeToken = (token) => (token.startsWith('@') ? `grupa ${groupLabel(token.slice(1))}` : token)
