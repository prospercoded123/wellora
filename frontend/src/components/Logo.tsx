import Wordmark from './Wordmark'
import wordmark from '@/assets/logo/wordmark-white.png'
import { homeHref } from '@/lib/routes'
import { SECTIONS, sectionHref } from '@/lib/sections'

/** The wordmark, linking to the top of the home page. */
export default function Logo({ small = false, onLight = false }: { small?: boolean; onLight?: boolean }) {
  return (
    <a href={homeHref(sectionHref(SECTIONS.top))} className="flex w-fit shrink-0 items-center rounded-btn" aria-label="Wellora home">
      <Wordmark src={wordmark} width={326} height={72} onLight={onLight} className={`w-auto ${small ? 'h-5' : 'h-[26px]'}`} />
    </a>
  )
}
