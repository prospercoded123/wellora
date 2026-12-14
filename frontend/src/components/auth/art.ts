import type { Art } from '../page/PageHero'
import armchairsDark from '@/assets/illustrations/talking-armchairs-dark.webp'
import armchairsLight from '@/assets/illustrations/talking-armchairs.webp'
import privacyDark from '@/assets/illustrations/privacy-dark.webp'
import privacyLight from '@/assets/illustrations/privacy.webp'

/** The side panel illustration for each auth page. */
export const AUTH_ART = {
  signUp: { dark: privacyDark, light: privacyLight, width: 700, height: 758 },
  logIn: { dark: armchairsDark, light: armchairsLight, width: 700, height: 500 },
  resetPassword: { dark: privacyDark, light: privacyLight, width: 700, height: 758 },
} satisfies Record<string, Art>
