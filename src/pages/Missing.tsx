// What the app shows for an address it doesn't draw: an old project address forwards to its new page, and
// anything else is the 404 page. It lives apart from the shell because the list of old addresses comes from
// every project, which most visits never need.
import { useEffect, type ReactNode } from 'react'
import { redirect } from '../router'
import { movedTo } from '../routes'
import NotFound from './NotFound'

/** `fallback` is what to show when the address didn't move (the 404 page unless a section has its own message). */
export default function Missing({ route, fallback }: { route: string; fallback?: ReactNode }) {
  const moved = movedTo(route)
  useEffect(() => {
    if (moved) redirect(moved)
  }, [moved])
  return moved ? null : (fallback ?? <NotFound />)
}

/** The tab title and link-preview tags for a path, loaded with the rest of the page list. */
export { pageAt } from '../routes'
