// src/BadThemeDemo.jsx
import { useEffect, useState } from 'react'

const KEY = 'theme' // 'light' | 'dark' | 'system'

function applyTheme(t) {
  const el = document.documentElement
  const sysDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches
  const wantsDark = t === 'dark' || (t === 'system' && sysDark)
  el.classList.toggle('dark', wantsDark)
}

function ThemeBadgeBad() {
  const [theme, setTheme] = useState('system')

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY) || 'system'
      setTheme(saved)
      applyTheme(saved)
    } catch (error) {
      console.error(error)
    }

    const onStorage = (e) => {
      if (e.key === KEY) {
        const next = e.newValue || 'system'
        setTheme(next)
        applyTheme(next)
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  return (
    <p className="text-base">
      Current theme: <strong className="font-semibold">{theme}</strong>
    </p>
  )
}

function ThemeToggleBad() {
  const set = (t) => {
    localStorage.setItem(KEY, t)
    applyTheme(t)
    // 같은 탭에서도 즉시 반응시키려고 storage 이벤트 흉내
    window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: t }))
  }

  return (
    <div className="flex gap-2">
      <button
        onClick={() => set('light')}
        className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
      >
        Light
      </button>
      <button
        onClick={() => set('dark')}
        className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
      >
        Dark
      </button>
      <button
        onClick={() => set('system')}
        className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
      >
        System
      </button>
    </div>
  )
}

export default function BadThemeDemo() {
  return (
    <div className="min-h-full font-sans p-6 grid gap-6">
      <section className="p-6 border border-zinc-300 dark:border-zinc-700 rounded-2xl">
        <h2 className="text-xl font-bold mb-3">BAD: localStorage 직접 접근 + 컴포넌트별 구독</h2>
        <div className="space-y-4">
          <ThemeBadgeBad />
          <ThemeToggleBad />
          <ThemeBadgeBad />
        </div>
      </section>
    </div>
  )
}
