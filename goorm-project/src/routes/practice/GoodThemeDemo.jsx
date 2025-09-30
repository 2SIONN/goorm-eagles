// ThemeToggle.jsx — 훅(useTheme) + setter + 토글 UI 한 파일

import { useEffect, useSyncExternalStore } from 'react'

/** 공용 키 */
const KEY = 'theme' // 'light' | 'dark' | 'system'

/** 클라 스냅샷: 현재 테마 문자열 */
function getSnapshot() {
  try {
    return localStorage.getItem(KEY) || 'system'
  } catch {
    return 'system'
  }
}

/** SSR 스냅샷: 브라우저 API 없음 → 보수적 기본값 */
function getServerSnapshot() {
  return 'system'
}

/** 구독: storage(다른 탭) + matchMedia(시스템 테마) + CustomEvent(같은 탭) */
function subscribe(cb) {
  // 다른 탭 변경
  const onStorage = (e) => {
    if (e.key === KEY) {
      cb()
    }
  }

  // 시스템 테마 변경
  const mql =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null

  const onMedia = () => {
    // 'system'으로 설정된 경우에만 반응하여 불필요 렌더 감소
    try {
      if ((localStorage.getItem(KEY) || 'system') === 'system') {
        cb()
      }
    } catch (error) {
      console.error(error)
    }
  }

  // 같은 탭 변경(커스텀 이벤트)
  const onCustom = (e) => {
    if (e?.detail?.key === KEY) {
      cb()
    }
  }

  window.addEventListener('storage', onStorage)
  window.addEventListener('theme:changed', onCustom)
  if (mql) {
    if (mql.addEventListener) {
      mql.addEventListener('change', onMedia)
    } else if (mql.addListener) {
      mql.addListener(onMedia)
    } // Safari 구형 폴백
  }

  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener('theme:changed', onCustom)
    if (mql) {
      if (mql.removeEventListener) {
        mql.removeEventListener('change', onMedia)
      } else if (mql.removeListener) {
        mql.removeListener(onMedia)
      }
    }
  }
}

/** 훅: 현재 테마 문자열('light' | 'dark' | 'system') */
function useTheme() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
/** 같은/다른 탭 모두 반영되는 setter */
function setTheme(next) {
  try {
    const cur = localStorage.getItem(KEY) || 'system'
    if (cur === next) {
      return
    } // 동일 값이면 skip
    localStorage.setItem(KEY, next)
  } catch (error) {
    console.error(error)
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('theme:changed', { detail: { key: KEY, value: next } }))
  }
}
function ThemeBadge() {
  const theme = useTheme()

  // Tailwind 다크모드 클래스 동기화 (렌더 이후)
  useEffect(() => {
    const sysDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches
    const wantsDark = theme === 'dark' || (theme === 'system' && sysDark)
    document.documentElement.classList.toggle('dark', wantsDark)
  }, [theme])

  return (
    <p className="text-base">
      Current theme: <strong className="font-semibold">{theme}</strong>
    </p>
  )
}

/** 현재 스냅샷이 다크인지 판정 */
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

/** 토글 UI 컴포넌트 (기본 내보내기) */
export default function ThemeToggle() {
  const theme = useTheme()

  // DOM 클래스 토글 (하이드레이션 안전: 클라에서만)
  useEffect(() => {
    const el = document.documentElement
    el.classList.toggle('dark', wantsDark(theme))
  }, [theme])

  return (
    <div className="min-h-dvh font-sans p-6 grid gap-6 bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
      <section className="p-6 border border-zinc-300 dark:border-zinc-700 rounded-2xl">
        <h2 className="text-xl font-bold mb-3">GOOD: useSyncExternalStore 단일 스토어</h2>
        <div className="space-y-4">
          <ThemeBadge />
          <div
            role="group"
            aria-label="Theme selection"
            style={{ display: 'flex', gap: 8, alignItems: 'center' }}
          >
            <button
              className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              onClick={() => setTheme('light')}
              aria-pressed={theme === 'light'}
            >
              Light
            </button>
            <button
              className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              onClick={() => setTheme('dark')}
              aria-pressed={theme === 'dark'}
            >
              Dark
            </button>
            <button
              className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              onClick={() => setTheme('system')}
              aria-pressed={theme === 'system'}
            >
              System
            </button>
          </div>
          <ThemeBadge />
        </div>
      </section>
    </div>
  )
}
