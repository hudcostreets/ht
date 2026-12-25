import { type RefObject, useLayoutEffect, useState } from 'react'

/** Content-box layout width of an element (not scaled by transforms), tracked with a `ResizeObserver` (0 until measured). */
export function useWidth(ref: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const { paddingLeft, paddingRight } = getComputedStyle(el)
    setWidth(Math.round(el.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)))
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return width
}
