import { autoUpdate, flip, FloatingPortal, offset, shift, useFloating } from '@floating-ui/react'
import { type ReactNode, useEffect, useState } from 'react'
import { type Tip, TipContext } from '../hooks/useTip'


/**
 * One shared tooltip for many (possibly moving, SVG) targets: hover with a mouse, tap on touch. The tooltip follows
 * its target every frame, and closes if the target unmounts (e.g. a vehicle leaving the scene).
 */
export function TipProvider({ children }: { children: ReactNode }) {
  const [tip, setTip] = useState<Tip | null>(null)
  const { refs: { setFloating }, floatingStyles } = useFloating({
    open: !!tip,
    placement: 'top',
    elements: { reference: tip?.target ?? null },
    middleware: [offset(8), flip(), shift({ padding: 8 })],
    whileElementsMounted: (ref, floating, update) => autoUpdate(ref, floating, () => {
      if (ref instanceof Element && !ref.isConnected) setTip(null)
      else update()
    }, { animationFrame: true }),
  })
  // A tap elsewhere closes a tapped-open tip.
  useEffect(() => {
    if (!tip) return
    const close = (e: globalThis.PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.target !== tip.target) setTip(null)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [tip])
  return (
    <TipContext.Provider value={setTip}>
      {children}
      {tip && (
        <FloatingPortal>
          <div ref={setFloating} className="tip" style={floatingStyles}>{tip.content}</div>
        </FloatingPortal>
      )}
    </TipContext.Provider>
  )
}
