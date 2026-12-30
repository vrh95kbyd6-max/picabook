import type { Route } from './types'

export function parseHash(hash: string): Route {
  const path = decodeURIComponent(hash.replace(/^#/, '') || '/')
  const parts = path.split('/').filter(Boolean)

  if (parts.length === 0) return { name: 'home' }
  if (parts[0] === 'search') return { name: 'search' }
  if (parts[0] === 'alerts') return { name: 'alerts' }
  if (parts[0] === 'groups' && parts[1]) return { name: 'group', id: parts[1] }
  if (parts[0] === 'groups') return { name: 'groups' }
  if (parts[0] === 'messages' && parts[1]) return { name: 'dm', handle: parts[1] }
  if (parts[0] === 'messages') return { name: 'messages' }
  if (parts[0] === 'me') return { name: 'me' }
  if (parts[0] === 'u' && parts[1]) return { name: 'profile', handle: parts[1] }
  if (parts[0] === 'tag' && parts[1]) return { name: 'tag', tag: parts[1] }
  return { name: 'home' }
}

export function routeToHash(route: Route): string {
  switch (route.name) {
    case 'home':
      return '#/'
    case 'search':
      return '#/search'
    case 'alerts':
      return '#/alerts'
    case 'groups':
      return '#/groups'
    case 'group':
      return `#/groups/${encodeURIComponent(route.id)}`
    case 'messages':
      return '#/messages'
    case 'dm':
      return `#/messages/${encodeURIComponent(route.handle)}`
    case 'me':
      return '#/me'
    case 'profile':
      return `#/u/${encodeURIComponent(route.handle)}`
    case 'tag':
      return `#/tag/${encodeURIComponent(route.tag)}`
  }
}

export function navigate(route: Route) {
  const next = routeToHash(route)
  if (window.location.hash !== next) {
    window.location.hash = next
  }
}
