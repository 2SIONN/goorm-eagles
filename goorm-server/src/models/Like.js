import mongoose from "mongoose"

const likeSchema = new mongoose.Schema(
  {
    post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  },
  { timestamps: true }
)

// 같은 유저가 같은 글을 두 번 좋아요 못 하도록
likeSchema.index({ post: 1, user: 1 }, { unique: true })

export const Like = mongoose.model("Like", likeSchema)