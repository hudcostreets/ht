import { Clock } from './lib/kine'
import { DEFAULT_CONFIG } from './model/config'

/** The app's virtual clock (minutes, looping hourly). URL sync and hotkeys live in `App`. */
export const clock = new Clock({ period: DEFAULT_CONFIG.period, speed: 2.5 })
