import { createContext, type PointerEvent, type ReactNode, useCallback, useContext } from 'react'

export type Tip = { content: ReactNode, target: Element }

export const TipContext = createContext<(tip: Tip | null) => void>(() => {})

/** Props that show `content` in the shared tooltip, anchored to the element they're spread on. */
export function useTip(): (content: ReactNode) => {
  onPointerEnter: (e: PointerEvent<Element>) => void
  onPointerLeave: (e: PointerEvent<Element>) => void
  onPointerDown: (e: PointerEvent<Element>) => void
} {
  const set = useContext(TipContext)
  return useCallback((content: ReactNode) => ({
    onPointerEnter: (e: PointerEvent<Element>) => { if (e.pointerType === 'mouse') set({ content, target: e.currentTarget }) },
    onPointerLeave: (e: PointerEvent<Element>) => { if (e.pointerType === 'mouse') set(null) },
    onPointerDown: (e: PointerEvent<Element>) => { if (e.pointerType !== 'mouse') set({ content, target: e.currentTarget }) },
  }), [set])
}
