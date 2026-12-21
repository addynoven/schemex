'use client'

import React from 'react'
import { ThemeContext } from './useTheme'

/**
 * v2 "yellow" is a single light design. The context stays so existing callers keep working,
 * but the theme is always light and the old dark class is never applied.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const noop = () => {}
  return (
    <ThemeContext.Provider value={{ theme: 'light', resolvedTheme: 'light', setTheme: noop, toggleTheme: noop }}>
      {children}
    </ThemeContext.Provider>
  )
}
