import { useSyncExternalStore } from 'react'
import type { Clock, ClockState } from './clock'

/**
 * Subscribe to (a slice of) a `Clock`. The component re-renders only when the selected value changes, so select
 * primitives (e.g. `s => Math.floor(s.t)` for a minute readout); object-valued selectors would re-render every tick.
 */
export function useClock<T = ClockState>(clock: Clock, select?: (s: ClockState) => T): T {
  const get = () => (select ? select(clock.getSnapshot()) : clock.getSnapshot() as T)
  // Server rendering (the share-image Worker) reads the clock as it stands.
  return useSyncExternalStore(clock.subscribe, get, get)
}
