import { useEffect } from 'react'

import { useTheme } from './useTheme'

const KEY = 'theme'

function wantsDark(theme) {
  if (theme === 'dark') {
    return true
  }
  if (theme === 'light') {
    return false
  }
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

function setTheme(next) {
  try {
    const cur = localStorage.getItem(KEY) || 'system'
    if (cur !== next) {
      localStorage.setItem(KEY, next)
    }
  } catch (error) {
    console.error(error)
  }
  if (typeof window !== 'undefined') {
    // 같은 탭 즉시 반영을 원하면 커스텀 이벤트를 쓰는 패턴도 가능
    window.dispatchEvent(new CustomEvent('theme:changed', { detail: { key: KEY, value: next } }))
  }
}

export default function ThemeToggle() {
  const theme = useTheme()

  // HTML에 .dark 클래스 토글 (클라이언트에서만)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', wantsDark(theme))
  }, [theme])

  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <span>
        Theme: <b>{theme}</b>
      </span>
      <button onClick={() => setTheme('light')}>Light</button>
      <button onClick={() => setTheme('dark')}>Dark</button>
      <button onClick={() => setTheme('system')}>System</button>
    </div>
  )
}
