import { useState } from "react";
import { Heart, MessageCircle } from "lucide-react";

type CommunityReply = {
  id: string;
  user: string;
  text: string;
  time: string;
};

type CommunityComment = {
  id: string;
  user: string;
  text: string;
  time: string;
  likesCount: number;
  isLiked: boolean;
  replies: CommunityReply[];
};

type PostModel = {
  id: string;
  user: string;
  surah: string;
  body: string;
  time: string;
  likesCount: number;
  isLiked: boolean;
  comments: CommunityComment[];
};

const seedPosts: PostModel[] = [
  {
    id: "post-1",
    user: "Aisha N.",
    surah: "Ash-Sharh - 5",
    body: "This verse landed for me today during work stress. Allah's reminder that ease follows hardship - I'm holding it close.",
    time: "2h",
    likesCount: 24,
    isLiked: false,
    comments: [
      {
        id: "c1",
        user: "Sana",
        text: "I felt this verse in my morning prayer - it settled the anxiety in my chest.",
        time: "1h",
        likesCount: 12,
        isLiked: false,
        replies: [
          {
            id: "r1",
            user: "Mira",
            text: "Same. It became my quiet mantra today.",
            time: "45m",
          },
        ],
      },
    ],
  },
  {
    id: "post-2",
    user: "Yusuf K.",
    surah: "Al-Baqarah - 153",
    body: "Sharing my reflection on patience - sabr is not passive waiting, it is active trust.",
    time: "5h",
    likesCount: 18,
    isLiked: false,
    comments: [
      {
        id: "c2",
        user: "Farah",
        text: "This verse reminded me that action and prayer walk together.",
        time: "3h",
        likesCount: 7,
        isLiked: false,
        replies: [],
      },
    ],
  },
];

export function CommunityPanel() {
  const [posts, setPosts] = useState<PostModel[]>(seedPosts);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [activeCommentPostId, setActiveCommentPostId] = useState<string | null>(null);
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);

  const handlePostLike = (postId: string) => {
    setPosts((current) =>
      current.map((post) =>
        post.id === postId
          ? {
              ...post,
              isLiked: !post.isLiked,
              likesCount: post.isLiked ? post.likesCount - 1 : post.likesCount + 1,
            }
          : post,
      ),
    );
  };

  const handleCommentLike = (postId: string, commentId: string) => {
    setPosts((current) =>
      current.map((postItem) =>
        postItem.id === postId
          ? {
              ...postItem,
              comments: postItem.comments.map((comment) =>
                comment.id === commentId
                  ? {
                      ...comment,
                      isLiked: !comment.isLiked,
                      likesCount: comment.isLiked ? comment.likesCount - 1 : comment.likesCount + 1,
                    }
                  : comment,
              ),
            }
          : postItem,
      ),
    );
  };

  const handlePostComment = (postId: string) => {
    const draft = commentDrafts[postId];
    if (!draft?.trim()) return;

    setPosts((current) =>
      current.map((post) =>
        post.id === postId
          ? {
              ...post,
              comments: [
                ...post.comments,
                {
                  id: `${post.id}-comment-${Date.now()}`,
                  user: "You",
                  text: draft.trim(),
                  time: "now",
                  likesCount: 0,
                  isLiked: false,
                  replies: [],
                },
              ],
            }
          : post,
      ),
    );
    setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
    setActiveCommentPostId(null);
  };

  const handleCommentReply = (postId: string, commentId: string) => {
    const draft = replyDrafts[commentId];
    if (!draft?.trim()) return;

    setPosts((current) =>
      current.map((post) =>
        post.id === postId
          ? {
              ...post,
              comments: post.comments.map((comment) =>
                comment.id === commentId
                  ? {
                      ...comment,
                      replies: [
                        ...comment.replies,
                        {
                          id: `${comment.id}-${Date.now()}`,
                          user: "You",
                          text: draft.trim(),
                          time: "now",
                        },
                      ],
                    }
                  : comment,
              ),
            }
          : post,
      ),
    );
    setReplyDrafts((prev) => ({ ...prev, [commentId]: "" }));
    setActiveReplyId(null);
  };

  return (
    <div className="divide-y divide-gold/10">
      {posts.map((post) => (
        <article key={post.id} className="py-5 first:pt-1">
          <header className="mb-3 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={post.user} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-teal">{post.user}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {post.surah} - {post.time}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handlePostLike(post.id)}
              className={`haptic inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] transition ${
                post.isLiked ? "bg-[rgba(197,160,89,0.16)] text-[#C5A059]" : "text-black dark:text-white"
              }`}
            >
              <Heart
                size={14}
                fill={post.isLiked ? "#C5A059" : "none"}
                color={post.isLiked ? "#C5A059" : "currentColor"}
              />
              {post.likesCount}
            </button>
          </header>

          <p className="pl-11 text-[13px] leading-relaxed text-foreground/90">{post.body}</p>

          <div className="ml-11 mt-3 flex items-center gap-4 text-[11px] text-muted-foreground">
            <button type="button" onClick={() => handlePostLike(post.id)} className="font-medium text-teal">
              Like
            </button>
            <button
              type="button"
              onClick={() => setActiveCommentPostId((current) => (current === post.id ? null : post.id))}
              className="inline-flex items-center gap-1 font-medium text-teal"
            >
              <MessageCircle size={12} />
              Comment
            </button>
            <span>{post.likesCount} likes</span>
            <span>{post.comments.length} comments</span>
          </div>

          {activeCommentPostId === post.id && (
            <div className="ml-11 mt-3 flex items-center gap-2">
              <Avatar name="You" size="sm" />
              <input
                type="text"
                placeholder={`Reply to ${post.user}`}
                className="min-w-0 flex-1 border-0 border-b border-gold/30 bg-transparent px-0 py-2 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-gold"
                value={commentDrafts[post.id] || ""}
                onChange={(event) => setCommentDrafts({ ...commentDrafts, [post.id]: event.target.value })}
                onKeyDown={(event) => {
                  if (event.key === "Enter") handlePostComment(post.id);
                }}
              />
              <button
                type="button"
                onClick={() => handlePostComment(post.id)}
                className="haptic text-xs font-semibold text-gold"
              >
                Post
              </button>
            </div>
          )}

          <div className="ml-11 mt-4 space-y-4">
            {post.comments.map((comment) => (
              <div key={comment.id} className="flex items-start gap-3">
                <Avatar name={comment.user} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-teal">{comment.user}</p>
                    <span className="text-[11px] text-muted-foreground">{comment.time}</span>
                  </div>
                  <p className="mt-1 text-[13px] leading-relaxed text-foreground/90">{comment.text}</p>

                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                    <button
                      type="button"
                      onClick={() => handleCommentLike(post.id, comment.id)}
                      className="font-medium text-teal"
                    >
                      {comment.isLiked ? "Liked" : "Like"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveReplyId((current) => (current === comment.id ? null : comment.id))}
                      className="inline-flex items-center gap-1 font-medium text-teal"
                    >
                      <MessageCircle size={12} />
                      Reply
                    </button>
                    <span>{comment.likesCount} likes</span>
                    {comment.replies.length > 0 && <span>{comment.replies.length} replies</span>}
                  </div>

                  <div className="mt-3 space-y-3 border-l border-gold/25 pl-4">
                    {comment.replies.map((reply) => (
                      <div key={reply.id} className="flex items-start gap-2.5 text-xs text-foreground/80">
                        <Avatar name={reply.user} size="xs" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-teal">{reply.user}</p>
                            <span className="text-[10px] text-muted-foreground">{reply.time}</span>
                          </div>
                          <p className="mt-1 leading-relaxed">{reply.text}</p>
                        </div>
                      </div>
                    ))}

                    {activeReplyId === comment.id && (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder={`Reply to ${comment.user}`}
                          className="min-w-0 flex-1 border-0 border-b border-gold/30 bg-transparent px-0 py-2 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-gold"
                          value={replyDrafts[comment.id] || ""}
                          onChange={(event) =>
                            setReplyDrafts({ ...replyDrafts, [comment.id]: event.target.value })
                          }
                          onKeyDown={(event) => {
                            if (event.key === "Enter") handleCommentReply(post.id, comment.id);
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => handleCommentReply(post.id, comment.id)}
                          className="haptic text-xs font-semibold text-gold"
                        >
                          Send
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}

function Avatar({ name, size = "md" }: { name: string; size?: "xs" | "sm" | "md" }) {
  const initial = name.trim().charAt(0).toUpperCase();
  const sizeClass =
    size === "xs" ? "h-6 w-6 text-[10px]" : size === "sm" ? "h-8 w-8 text-xs" : "h-9 w-9 text-sm";

  return (
    <span
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full bg-gradient-gold font-semibold text-teal`}
    >
      {initial}
    </span>
  );
}
