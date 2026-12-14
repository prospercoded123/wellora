import { slug } from './chat'
import { isAppPath, currentPath, ROUTES } from './routes'

/* A practitioner's profile and booking pages. Ids are name slugs until the API gives real ones. */

/** Stays in the dashboard when you're already in it; otherwise the public profile. */
export const profileHref = (id: string) => `${isAppPath(currentPath()) ? ROUTES.find : ROUTES.practitioners}/${id}`

export const bookHref = (id: string) => `${ROUTES.find}/${id}/book`

/** For places that only know a practitioner's name, such as a past session. */
export const bookByName = (name: string) => bookHref(slug(name))

const PROFILE = new RegExp(`^(?:${ROUTES.find}|${ROUTES.practitioners})/([^/]+)$`)
const BOOK = new RegExp(`^${ROUTES.find}/([^/]+)/book$`)

/** The practitioner id in a profile or booking path, if this is one. */
export const matchPractitionerPath = (path: string) => {
  const book = BOOK.exec(path)
  if (book) return { id: book[1], booking: true }
  const profile = PROFILE.exec(path)
  return profile ? { id: profile[1], booking: false } : null
}
