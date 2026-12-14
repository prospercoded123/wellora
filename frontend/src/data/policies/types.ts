/** Shape of a policy page (refunds now; privacy and terms later). Rendered by components/policy/PolicyPage. */

export type PolicyBlock =
  | string // paragraph
  | { list: string[] } // bullet list
  | { steps: string[] } // numbered steps
  | { terms: [term: string, meaning: string][] } // definitions

export type PolicySection = { id: string; title: string; blocks: PolicyBlock[] }

export type Policy = {
  title: string
  /** Date of the last change, written out: 11 December 2026. */
  updated: string
  /** Not yet reviewed by a lawyer: the page says so. */
  draft?: boolean
  /** Plain-language summary shown first (docs/design/copy/legal/01-plain-summaries.md). */
  summary: string
  /** Optional quick table: situation and what happens. `refund` marks money back or no cost. */
  glance?: { title: string; rows: { when: string; outcome: string; refund: boolean }[] }
  sections: PolicySection[]
  contact: { title: string; body: string; action: string }
}
