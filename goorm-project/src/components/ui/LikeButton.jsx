import { useMemo, useOptimistic, useTransition } from 'react'

import { postsApi } from '@/api/posts'

function normalizeLikeRes(res) {
  // 서버가 likes | count | likeCount 중 무엇을 주든 흡수
  const likes = Number(res?.likes ?? res?.count ?? res?.likeCount ?? 0) || 0
  const liked = !!res?.liked
  return { liked, likes }
}

export function LikeButton({ postId, initiallyLiked = false, initialCount = 0, onSettled }) {
  const [isPending, startTrans] = useTransition()

  // ✅ base는 "서버 스냅샷" → 참조 안정화 필수
  const base = useMemo(
    () => ({ liked: !!initiallyLiked, likes: Number(initialCount) || 0 }),
    [initiallyLiked, initialCount]
  )

  // ✅ 액션을 타입으로 구분 (가독성↑, 버그↓)
  const [optimistic, setOptimistic] = useOptimistic(base, (curr, action) => {
    switch (action?.type) {
      case 'sync': {
        const snap = normalizeLikeRes(action.payload)
        return { liked: snap.liked, likes: snap.likes }
      }
      case 'toggle': {
        const nextLike = !!action.like
        const delta = nextLike === curr.liked ? 0 : nextLike ? +1 : -1
        return { liked: nextLike, likes: (Number(curr.likes) || 0) + delta }
      }
      default:
        return curr
    }
  })

  const onToggle = () => {
    const nextLike = !optimistic.liked

    startTrans(async () => {
      // 1) 먼저 낙관 토글
      setOptimistic({ type: 'toggle', like: nextLike })

      let ok = true
      let error

      try {
        // 2) 서버 호출
        const res = await postsApi.like(postId, { like: nextLike })
        // 3) 서버 스냅샷으로 동기화 (키 이름이 달라도 OK)
        setOptimistic({ type: 'sync', payload: res })
      } catch (e) {
        ok = false
        error = e
        // 4) 실패 시 롤백 (반대 토글)
        setOptimistic({ type: 'toggle', like: !nextLike })
      } finally {
        // 5) 상위 통지 (한 번만)
        onSettled?.({ ok, error })
      }
    })
  }

  return (
    <button
      onClick={onToggle}
      disabled={isPending}
      className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 disabled:opacity-60"
      aria-pressed={optimistic.liked}
      title={optimistic.liked ? '좋아요 취소' : '좋아요'}
    >
      <span>{optimistic.liked ? '❤️' : '🤍'}</span>
      <span className="text-sm">{optimistic.likes}</span>
      {isPending && <span className="text-xs text-slate-500">업데이트 중…</span>}
    </button>
  )
}
