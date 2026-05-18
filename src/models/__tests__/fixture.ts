import { getHollandTunnelConfig } from '../TunnelConfigs'
import type { TunnelsConfig } from '../Tunnels'

// Test fixture: a Holland-Tunnel config with viewport-dependent dimensions
// pinned to fixed values, so tests don't depend on JSDOM's `window.innerWidth`.
const FIXED = {
  laneWidthPx: 800,
  fadeDistPx: 100,
  sideStagingOffsetPx: 35,
}

export function getTestConfig(): TunnelsConfig {
  const cfg = getHollandTunnelConfig()
  for (const dir of ['eb', 'wb'] as const) {
    const t = cfg[dir]
    t.laneWidthPx = FIXED.laneWidthPx
    t.fadeDistPx = FIXED.fadeDistPx
    t.sideStagingOffsetPx = FIXED.sideStagingOffsetPx
    // W/b pen is right-aligned; recompute pen.x against the pinned width.
    if (dir === 'wb') t.pen.x = FIXED.laneWidthPx - t.pen.w
  }
  return cfg
}

export const TEST_CONFIG = getTestConfig()
