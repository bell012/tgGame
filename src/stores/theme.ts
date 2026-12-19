import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { syncIdleStatusBarColor } from '@/utils/sheetStatusBar'

export type Theme = 'light' | 'dark'

export const useThemeStore = defineStore('theme', () => {
  const theme = ref<Theme>('dark')

  const syncSystemThemeColor = () => {
    const html = document.documentElement
    const computedStyle = getComputedStyle(html)
    const systemUiThemeColor = computedStyle.getPropertyValue('--color-background-level-2').trim()
    const pageBackgroundColor = computedStyle.getPropertyValue('--color-background-level-1').trim()
    const bodyBackgroundColor = document.body
      ? getComputedStyle(document.body).backgroundColor.trim()
      : ''
    const resolvedSystemUiThemeColor = systemUiThemeColor || bodyBackgroundColor
    const resolvedBackgroundColor = pageBackgroundColor || bodyBackgroundColor

    if (resolvedSystemUiThemeColor) {
      syncIdleStatusBarColor(resolvedSystemUiThemeColor)
    }

    if (resolvedBackgroundColor) {
      html.style.backgroundColor = resolvedBackgroundColor
      if (document.body) {
        document.body.style.backgroundColor = resolvedBackgroundColor
      }
    }
  }

  const initTheme = () => {
    const storedTheme = localStorage.getItem('theme')
    theme.value = storedTheme === 'light' ? 'light' : 'dark'
    if (storedTheme !== theme.value) {
      localStorage.setItem('theme', theme.value)
    }
    applyTheme(theme.value)
  }

  const applyTheme = (newTheme: Theme) => {
    const html = document.documentElement
    html.style.colorScheme = newTheme

    if (newTheme === 'dark') {
      html.classList.remove('light')
      html.classList.add('dark')
    } else {
      html.classList.remove('dark')
      html.classList.add('light')
    }
    setTimeout(() => {
      syncSystemThemeColor()
    }, 0)
  }

  const setTheme = (newTheme: Theme) => {
    theme.value = newTheme
    localStorage.setItem('theme', newTheme)
    applyTheme(newTheme)
  }

  const toggleTheme = () => {
    const newTheme = theme.value === 'light' ? 'dark' : 'light'
    setTheme(newTheme)
  }

  watch(theme, newTheme => {
    applyTheme(newTheme)
  })

  return {
    theme,
    initTheme,
    setTheme,
    toggleTheme
  }
})
