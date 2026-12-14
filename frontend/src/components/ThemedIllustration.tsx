import type { ImgHTMLAttributes } from 'react'
import { THEMES, useTheme } from '@/lib/theme'

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & { dark: string; light: string }

/** An illustration that swaps its file with the theme: `dark` on the dark theme, `light` on the light one. */
export default function ThemedIllustration({ dark, light, ...rest }: Props) {
  const { theme } = useTheme()
  return <img src={theme === THEMES.dark ? dark : light} {...rest} />
}
