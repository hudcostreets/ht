import { describe, it, expect } from 'vitest'
import { Car } from '../Car'
import { Tunnel } from '../Tunnel'
import { TEST_CONFIG as HOLLAND_TUNNEL_CONFIG } from './fixture'

describe('Car', () => {
  it('should create and position a normal flow car', () => {
    const tunnel = new Tunnel(HOLLAND_TUNNEL_CONFIG.eb)
    const car = new Car({
      tunnel,
      laneId: 'L',
      id: '0',
      spawnMin: 5,
    })

    // At spawn time, car should be at tunnel entrance
    // Eastbound offset is 45, so relative minute 5 = absolute minute 50
    const pos = car.getPos(50)
    expect(pos.state).toBe('transiting')
    expect(pos.x).toBe(0) // Tunnel entrance
  })

  // R cars no longer queue in R lane — they merge to L lane during the
  // blocked period (see `Car.ts:30` `shouldMergeToL`). Skipped until/unless
  // R-lane queueing is restored (CLAUDE.md still describes the queue model).
  it.skip('should handle queued car', () => {
    const tunnel = new Tunnel(HOLLAND_TUNNEL_CONFIG.eb)
    const car = new Car({
      tunnel,
      laneId: 'R',
      id: '0',
      spawnMin: 0,
      spawnQueue: { offset: { x: 30, y: 0 }, minsBeforeDequeueing: 9, minsDequeueing: 1, }
    })

    // Check at absolute minute 45 (relative minute 0) when car spawns
    const pos = car.getPos(45)

    expect(pos).toBeTruthy()
    expect(pos!.state).toBe('queued')
  })
})
