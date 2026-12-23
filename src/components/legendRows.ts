import type { Config } from '../model/config'

export type Row = { swatch: 'green' | 'red' | 'car' | 'lead' | 'sweep' | 'pace' | 'traffic', label: string }

/** The legend's rows, for a config: the lead car's only when there is one, a warning when bikes will meet traffic. */
export function legendRows({ lead, traffic }: Config): Row[] {
  return [
    { swatch: 'green', label: 'Bike space' },
    { swatch: 'red', label: 'Buffer' },
    { swatch: 'car', label: 'Car space' },
    ...lead ? [{ swatch: 'lead', label: '"Lead car" keeps bikes behind traffic' } as Row] : [],
    { swatch: 'sweep', label: '"Sweep" clears stragglers' },
    { swatch: 'pace', label: '"Pace car" reopens lane to cars' },
    ...traffic === 'jam' && !lead ? [{ swatch: 'traffic', label: 'Bike in traffic (no lead car)' } as Row] : [],
  ]
}
