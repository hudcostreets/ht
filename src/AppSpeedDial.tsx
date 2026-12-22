import { SpeedDial, type SpeedDialAction } from 'use-kbd'
import { HccsLogo } from './components/HccsLogo'
import { GitHubIcon, ThemeCycleIcon } from './components/SDIcons'
import { useTheme } from './theme'

const STATIC_ACTIONS: SpeedDialAction[] = [
  {
    key: 'hccs',
    label: 'Hudson County Complete Streets',
    icon: <HccsLogo />,
    href: 'https://hudcostreets.org/panynj',
  },
  {
    key: 'github',
    label: 'GitHub',
    icon: <GitHubIcon />,
    href: 'https://github.com/hudcostreets/ht',
  },
]

export function AppSpeedDial() {
  const { theme, cycleTheme } = useTheme()
  const themeAction: SpeedDialAction = {
    key: 'theme',
    label: `Theme: ${theme[0].toUpperCase()}${theme.slice(1)} (click to cycle)`,
    icon: <ThemeCycleIcon theme={theme} />,
    onClick: cycleTheme,
  }
  return <SpeedDial actions={[themeAction, ...STATIC_ACTIONS]} chevronMode="badge" />
}
