import { useSyncExternalStore } from 'react'
import type { Clock, ClockState } from './clock'

/**
 * Subscribe to (a slice of) a `Clock`. The component re-renders only when the selected value changes, so select
 * primitives (e.g. `s => Math.floor(s.t)` for a minute readout); object-valued selectors would re-render every tick.
 */
export function useClock<T = ClockState>(clock: Clock, select?: (s: ClockState) => T): T {
  return useSyncExternalStore(
    clock.subscribe,
    () => (select ? select(clock.getSnapshot()) : clock.getSnapshot() as T),
  )
}
