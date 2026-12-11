/** Page paths. No router yet: App picks the page from the path. */
export const ROUTES = {
  home: '/',
  refunds: '/refunds',
} as const

export type Route = (typeof ROUTES)[keyof typeof ROUTES]
