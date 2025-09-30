import { useMemo, useOptimistic, useTransition, useRef } from 'react'

import { postsApi } from '@/api/posts'

function normalizeLikeRes(res) {
  const src = res?.data ?? res
  const likes = Number(src?.likes ?? src?.likesCount ?? src?.count ?? src?.likeCount ?? 0) || 0
  const liked = !!src?.liked
  return { liked, likes }
}

export function LikeButton({ postId, initiallyLiked = false, initialCount = 0, onSettled }) {
  const [isPending, startTrans] = useTransition()
  const lastReqIdRef = useRef(0)

  const base = useMemo(
    () => ({ liked: !!initiallyLiked, likes: Number(initialCount) || 0, error: null }),
    [initiallyLiked, initialCount]
  )

  const [optimistic, setOptimistic] = useOptimistic(base, (curr, action) => {
    switch (action?.type) {
      case 'sync': {
        const snap = normalizeLikeRes(action.payload)
        return { ...curr, liked: snap.liked, likes: snap.likes, error: null }
      }
      case 'toggle': {
        const nextLike = !!action.like
        const delta = nextLike === curr.liked ? 0 : nextLike ? +1 : -1
        return { ...curr, liked: nextLike, likes: (Number(curr.likes) || 0) + delta, error: null }
      }
      case 'error': {
        return { ...curr, error: action.error ?? 'update_failed' }
      }
      default:
        return curr
    }
  })

  const onToggle = () => {
    const nextLike = !optimistic.liked

    startTrans(async () => {
      setOptimistic({ type: 'toggle', like: nextLike })

      const reqId = ++lastReqIdRef.current
      let ok = true,
        error

      try {
        const res = await postsApi.like(postId, { like: nextLike })
        if (reqId === lastReqIdRef.current) {
          setOptimistic({ type: 'sync', payload: res })
        }
      } catch (e) {
        ok = false
        error = e
        if (reqId === lastReqIdRef.current) {
          setOptimistic({ type: 'toggle', like: !nextLike }) // 롤백
          setOptimistic({ type: 'error', error: e?.message ?? 'update_failed' })
        }
      } finally {
        onSettled?.({ ok, error })
      }
    })
  }

  return (
    <button
      onClick={onToggle}
      disabled={isPending}
      data-state={optimistic.liked ? 'on' : 'off'}
      className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 disabled:opacity-60"
      aria-pressed={optimistic.liked}
      aria-label={optimistic.liked ? '좋아요 취소' : '좋아요'}
      title={optimistic.liked ? '좋아요 취소' : '좋아요'}
    >
      <span>{optimistic.liked ? '❤️' : '🤍'}</span>
      <span className="text-sm">{optimistic.likes}</span>
      {isPending && <span className="text-xs text-slate-500">업데이트 중…</span>}
      {optimistic.error && !isPending && <span className="text-xs text-red-500">실패</span>}
      <span aria-live="polite" className="sr-only">
        좋아요 수 {optimistic.likes}개
      </span>
    </button>
  )
}
