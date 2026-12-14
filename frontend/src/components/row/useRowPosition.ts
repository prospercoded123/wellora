import { useEffect, useRef, useState } from 'react'

// Tracks which card sits at the left edge of the row, and whether the row can scroll further.
export function useRowPosition(count: number) {
  const rowRef = useRef<HTMLUListElement>(null)
  const [index, setIndex] = useState(0)
  const [atEnd, setAtEnd] = useState(false)
  const [stops, setStops] = useState(count)

  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    const update = () => {
      const card = row.firstElementChild as HTMLElement | null
      const step = card ? card.offsetWidth + parseFloat(getComputedStyle(row).columnGap) : row.clientWidth
      const last = Math.round((row.scrollWidth - row.clientWidth) / step)
      setStops(Math.min(count, last + 1))
      setIndex(Math.min(last, Math.round(row.scrollLeft / step)))
      setAtEnd(row.scrollLeft + row.clientWidth >= row.scrollWidth - 4)
    }
    update()
    row.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      row.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [count])

  const scrollToCard = (i: number) => {
    const card = rowRef.current?.children[i] as HTMLElement | undefined
    card?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'start',
    })
  }

  return { rowRef, index, atEnd, stops, scrollToCard }
}
