let _token = '' // 토큰 문자열

//중복 없이, 삽입 순서 유지되는 Set에 콜백 함수들을 저장 -> 구독자 목록
const listeners = new Set()

function notify(value: string) {
  for (const fn of listeners) {
    try {
      fn(value)
    } catch (e) {
      console.error('[token subscriber error]', e)
    }
  }
}
export const token = {
  get: () => _token,
  set: (t) => {
    _token = t || ''
    notify(_token)
  },
  clear: () => {
    if (_token === '') {
      return
    }
    _token = ''
    notify(_token)
  },
  subscribe: (fn) => {
    listeners.add(fn)
    return () => listeners.delete(fn)
  },
}
