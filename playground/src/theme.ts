import { computed, shallowRef } from 'vue'

export const theme = shallowRef(document.documentElement.style.colorScheme as 'light' | 'dark')
export const themeLabel = computed(() => theme.value === 'dark'
  ? 'Switch to light mode'
  : 'Switch to dark mode')
export function toggleTheme() {
  theme.value = theme.value === 'dark'
    ? 'light'
    : 'dark'
  document.documentElement.style.colorScheme = theme.value
  document.documentElement.dataset.theme = theme.value
  try {
    localStorage.setItem('jsonbloom-theme', theme.value)
  }
  catch {
    // Storage may be disabled.
  }
}
