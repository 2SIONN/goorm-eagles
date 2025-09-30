import { jwtVerify } from "jose"

export async function requireAuth(req, res, next) {
  const hdr = req.headers.authorization || ""
  const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : null
  if (!token) return res.status(401).json({ error: "Unauthorized" })

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET)
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] })
    req.user = payload   // { sub, email, name }
    next()
  } catch (e) {
    return res.status(401).json({ error: "Invalid or expired token" })
  }
}

/**
 * ✅ 선택적 인증:
 * - Authorization 헤더가 없으면: 익명으로 통과 (req.user = undefined)
 * - 헤더가 있고 토큰이 유효하면: req.user 설정하고 통과
 * - 헤더가 있는데 토큰이 유효하지 않으면: 익명으로 통과(차단하지 않음)
 */
export async function requireAuthOptional(req, res, next) {
  const hdr = req.headers.authorization || ""
  const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : null

  if (!token) {
    return next()
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET)
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] })
    req.user = payload   // { sub, email, name }
  } catch {
    // 토큰이 있더라도 유효하지 않으면 익명으로 처리
    req.user = undefined
  }
  return next()
}
