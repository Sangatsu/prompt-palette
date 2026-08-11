import { useEffect, useState } from 'react'

export type ThemeMode = 'light' | 'dark' | 'system'

const THEME_KEY = 'prompt-palette-theme'
const ACCENT_KEY = 'prompt-palette-accent'
const DEFAULT_ACCENT = '#e96f4a'

const isThemeMode = (value: string | null): value is ThemeMode =>
  value === 'light' || value === 'dark' || value === 'system'

const isHexColor = (value: string | null): value is string =>
  Boolean(value && /^#[0-9a-f]{6}$/i.test(value))

export const useAppearance = () => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_KEY)
    return isThemeMode(saved) ? saved : 'system'
  })
  const [accentColor, setAccentColorState] = useState(() => {
    const saved = localStorage.getItem(ACCENT_KEY)
    return isHexColor(saved) ? saved : DEFAULT_ACCENT
  })
  const [systemIsDark, setSystemIsDark] = useState(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches,
  )

  const resolvedTheme = themeMode === 'system' ? (systemIsDark ? 'dark' : 'light') : themeMode

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (event: MediaQueryListEvent) => setSystemIsDark(event.matches)
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = resolvedTheme
    root.style.setProperty('--accent', accentColor)
    root.style.colorScheme = resolvedTheme
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute(
      'content',
      resolvedTheme === 'dark' ? '#181a18' : '#f7f5f0',
    )
  }, [accentColor, resolvedTheme])

  const setThemeMode = (mode: ThemeMode) => {
    localStorage.setItem(THEME_KEY, mode)
    setThemeModeState(mode)
  }

  const setAccentColor = (color: string) => {
    if (!isHexColor(color)) return
    localStorage.setItem(ACCENT_KEY, color)
    setAccentColorState(color)
  }

  return { themeMode, resolvedTheme, accentColor, setThemeMode, setAccentColor }
}
