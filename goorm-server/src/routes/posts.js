import express from "express"
import mongoose from "mongoose"
import { z } from "zod"
import { requireAuth, requireAuthOptional } from "../middleware/auth.js"
import { Post } from "../models/Post.js"
import { Like } from "../models/Like.js"

const { isValidObjectId } = mongoose
const router = express.Router()

// ===== 스키마 =====
const CreateSchema = z.object({
  title: z.string().min(1).max(200),
  body: z.string().max(10_000).optional().default(""),
  tags: z.array(z.string().trim().min(1)).max(20).optional().default([])
})

const UpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  body: z.string().max(10_000).optional(),
  tags: z.array(z.string().trim().min(1)).max(20).optional()
})

const ListQuerySchema = z.object({
  q: z.string().max(200).optional(),
  tag: z.string().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10)
})

const ToggleLikeSchema = z.object({ like: z.boolean() })

function ownerGuard(userId, doc) {
  return doc.author?.toString?.() === userId
}

function assertValidId(id) {
  if (!isValidObjectId(id)) {
    const err = new Error("InvalidId")
    err.status = 400
    throw err
  }
}

// ===== Create =====
router.post("/", requireAuth, async (req, res) => {
  const parsed = CreateSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.format() })

  const post = await Post.create({ ...parsed.data, author: req.user.sub })
  res.status(201).json({ post })
})

// ===== Read (단건) =====
router.get("/:id", requireAuthOptional, async (req, res) => {
  try {
    assertValidId(req.params.id)
    const post = await Post.findOne({ _id: req.params.id, isDeleted: false }).lean()
    if (!post) return res.status(404).json({ error: "NotFound" })

    // 옵션: 단건 응답에도 liked 붙이기
    let liked = false
    if (req.user?.sub) {
      liked = !!(await Like.exists({ post: post._id, user: req.user.sub }))
    }
    res.json({ post: { ...post, liked } })
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message || "InternalServerError" })
  }
})

// ===== List (검색/페이지네이션) =====
router.get("/", requireAuthOptional, async (req, res) => {
  const parsed = ListQuerySchema.safeParse(req.query)
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.format() })
  }

  const { q, tag, page, limit } = parsed.data
  const filter = { isDeleted: false }
  if (q) filter.$text = { $search: q }
  if (tag) filter.tags = tag // 부분 일치 원하면 { $in: [tag] } 또는 regex 사용

  try {
    const [items, total] = await Promise.all([
      Post.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Post.countDocuments(filter)
    ])

    let likedSet = new Set()
    if (req.user?.sub) {
      const ids = items.map(p => p._id)
      const likes = await Like.find({ user: req.user.sub, post: { $in: ids } })
        .select("post")
        .lean()
      likedSet = new Set(likes.map(x => String(x.post)))
    }

    const itemsWithLike = items.map(p => ({
      ...p,
      liked: likedSet.has(String(p._id))
    }))

    res.json({
      items: itemsWithLike,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    })
  } catch (err) {
    console.error("[GET /posts] error:", err)
    res.status(500).json({ error: "InternalServerError" })
  }
})

// ===== Update =====
router.patch("/:id", requireAuth, async (req, res) => {
  const parsed = UpdateSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: parsed.error.format() })

  assertValidId(req.params.id)
  const post = await Post.findById(req.params.id)
  if (!post || post.isDeleted) return res.status(404).json({ error: "NotFound" })
  if (!ownerGuard(req.user.sub, post)) return res.status(403).json({ error: "Forbidden" })

  Object.assign(post, parsed.data)
  await post.save()
  res.json({ post })
})

// ===== Soft Delete =====
router.delete("/:id", requireAuth, async (req, res) => {
  assertValidId(req.params.id)
  const post = await Post.findById(req.params.id)
  if (!post || post.isDeleted) return res.status(404).json({ error: "NotFound" })
  if (!ownerGuard(req.user.sub, post)) return res.status(403).json({ error: "Forbidden" })

  post.isDeleted = true
  await post.save()
  res.json({ ok: true })
})

// ===== Like Toggle =====
router.post("/:id/like", requireAuth, async (req, res) => {

  console.log(req)
    console.log(res)
  
  try {
    assertValidId(req.params.id)
    const parsed = ToggleLikeSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ error: parsed.error.format() })

    const { like } = parsed.data
    const userId = req.user.sub
    const postId = req.params.id

    const post = await Post.findOne({ _id: postId, isDeleted: false })
    if (!post) return res.status(404).json({ error: "NotFound" })

    const exists = await Like.findOne({ post: postId, user: userId }).lean()

    if (like) {
      if (!exists) {
        await Like.create({ post: postId, user: userId })
        await Post.updateOne({ _id: postId }, { $inc: { likesCount: 1 } })
      }
    } else {
      if (exists) {
        await Like.deleteOne({ _id: exists._id })
        await Post.updateOne({ _id: postId }, { $inc: { likesCount: -1 } })
      }
    }

    const fresh = await Post.findById(postId).lean()
    return res.json({ likes: fresh.likesCount ?? 0, liked: like })
  } catch (err) {
    console.error("[POST /posts/:id/like] error:", err)
    return res.status(err.status || 500).json({ error: err.message || "InternalServerError" })
  }
})

// ===== Like 상태 조회(선택) =====
router.get("/:id/like", requireAuthOptional, async (req, res) => {
  try {
    assertValidId(req.params.id)
    const post = await Post.findOne({ _id: req.params.id, isDeleted: false }).lean()
    if (!post) return res.status(404).json({ error: "NotFound" })

    let liked = false
    if (req.user?.sub) {
      liked = !!(await Like.exists({ post: post._id, user: req.user.sub }))
    }

    // 계약 단순화: liked만 반환 (또는 프론트 계약대로 유지)
    res.json({ liked })
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message || "InternalServerError" })
  }
})

export default router
