// API endpoint configuration.
//
// apiUrl()  — CDN/domain path (user-facing: /api/submit, /api/lottery/draw, etc.)
// adminUrl() — Direct IP (bypasses CDN for /api/admin/*, /api/entries, /api/visit)
//
// In dev mode both use relative paths → Vite proxy → localhost:3001.
// In production adminUrl() hits the origin server directly.

const CDN_BASE = import.meta.env.VITE_API_BASE_URL || ''
const ADMIN_BASE = ''

export function apiUrl(path) {
  if (CDN_BASE) return `${CDN_BASE}${path}`
  return path
}

export function adminUrl(path) {
  if (!ADMIN_BASE) return path
  return `${ADMIN_BASE}${path}`
}

export async function apiFetch(path, options = {}) {
  try {
    const res = await fetch(apiUrl(path), options)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function apiPost(path, body) {
  return apiFetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export async function trackVisit() {
  try {
    await fetch(apiUrl('/api/visit'), { method: 'POST' })
  } catch {}
}