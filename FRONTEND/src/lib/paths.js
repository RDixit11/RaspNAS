// Ścieżki w udziale: '/' to główny folder, '/Kadry/2026' — podfolder

export const apiPath = (path) => path.split('/').filter(Boolean).join('/')

export const shareUrl = (name) => `/pliki/${encodeURIComponent(name)}`

export const smbPath = (name) => `\\\\${window.location.hostname}\\${name}`
