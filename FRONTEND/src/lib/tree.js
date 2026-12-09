const toEntry = ({ name, type, size }) => ({ name, type: type === 'directory' ? 'dir' : 'file', size: size ?? 0 })

const foldersFirst = (a, b) => (a.type === b.type ? a.name.localeCompare(b.name, 'pl') : a.type === 'dir' ? -1 : 1)

export function listFolder(contents, path) {
  let level = contents
  for (const part of path.split('/').filter(Boolean)) {
    const folder = level.find((entry) => entry.type === 'directory' && entry.name === part)
    if (!folder) return null
    level = folder.children
  }
  return level.map(toEntry).sort(foldersFirst)
}

export const treeSize = (contents) =>
  contents.reduce((sum, entry) => sum + (entry.type === 'directory' ? treeSize(entry.children) : entry.size), 0)
