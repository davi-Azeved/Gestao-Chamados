import { create } from 'zustand'

const STORAGE_KEY = 'nsg-theme'

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme)
}

export const useThemeStore = create((set, get) => ({
  theme: 'dark',

  initTheme: () => {
    const saved = localStorage.getItem(STORAGE_KEY) || 'dark'
    applyTheme(saved)
    set({ theme: saved })
  },

  toggleTheme: () => {
    const next = get().theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem(STORAGE_KEY, next)
    applyTheme(next)
    set({ theme: next })
  },
}))
