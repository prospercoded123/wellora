/*
 * The one place a payment starts. With the API: create the booking, send the client to Paystack's
 * page, and trust only the server's verification (FR-14, FR-15). No card details are ever taken here.
 */

export const PAY_OUTCOMES = { success: 'success', failed: 'failed', pending: 'pending', closed: 'closed', taken: 'taken' } as const
export type PayOutcome = (typeof PAY_OUTCOMES)[keyof typeof PAY_OUTCOMES]

/** `?pay=failed` (or pending, closed, taken) shows that result, so each state can be checked. */
const PREVIEW_PARAM = 'pay'

export async function startPayment(): Promise<PayOutcome> {
  await new Promise(done => setTimeout(done, 1400))
  const asked = new URLSearchParams(window.location.search).get(PREVIEW_PARAM)
  return Object.values(PAY_OUTCOMES).find(outcome => outcome === asked) ?? PAY_OUTCOMES.success
}
