'use client'
import { useSyncExternalStore } from 'react'

const KEY = 'theme' // 'light' | 'dark' | 'system'

// 현재값 스냅샷(클라이언트)
function getSnapshot() {
  try {
    return localStorage.getItem(KEY) || 'system'
  } catch {
    return 'system'
  }
}

// SSR 스냅샷(브라우저 API 없음)
function getServerSnapshot() {
  return 'system'
}

// 변경 구독: storage(다른 탭) + matchMedia(시스템 다크모드)
function subscribe(cb) {
  const onStorage = (e) => {
    if (e.key === KEY) {
      cb()
    }
  }
  const mql =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null
  const onMedia = () => cb()

  window.addEventListener('storage', onStorage)
  mql?.addEventListener?.('change', onMedia)

  return () => {
    window.removeEventListener('storage', onStorage)
    mql?.removeEventListener?.('change', onMedia)
  }
}

export function useTheme() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
