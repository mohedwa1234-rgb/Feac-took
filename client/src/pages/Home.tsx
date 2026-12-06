import React, { useCallback, useEffect, useState } from 'react';
import {
  Heart,
  ImagePlus,
  Languages,
  MessageCircle,
  Send,
  Sparkles,
  Video,
} from 'lucide-react';
import { api } from '@/lib/api';
import type { Comment, Post } from '@shared/schema';
import { toast } from '@/components/ui/Toaster';
import { useAuth } from '@/hooks/useAuth';

const inputClass =
  'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring';

const PostCard: React.FC<{ post: Post; onLike: (post: Post) => void }> = ({ post, onLike }) => {
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commenting, setCommenting] = useState(false);
  const [translated, setTranslated] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);
  const [targetLanguage, setTargetLanguage] = useState('en');

  const loadComments = async () => {
    setCommentsLoading(true);
    try {
      const data = await api.get(`/posts/${post.id}/comments`);
      setComments(Array.isArray(data) ? data : []);
    } catch (err: any) {
      toast('خطأ', err?.message || 'تعذر تحميل التعليقات');
    } finally {
      setCommentsLoading(false);
    }
  };

  const toggleComments = () => {
    if (!showComments && comments.length === 0) loadComments();
    setShowComments((prev) => !prev);
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setCommenting(true);
    try {
      const created = await api.post(`/posts/${post.id}/comments`, { content: commentText.trim() });
      setComments((prev) => [...prev, created]);
      setCommentText('');
    } catch (err: any) {
      toast('خطأ', err?.message || 'تعذر إضافة التعليق');
    } finally {
      setCommenting(false);
    }
  };

  const handleTranslate = async () => {
    if (!post.content) return;
    setTranslating(true);
    try {
      const res = await api.post('/translate', { text: post.content, targetLanguage });
      setTranslated(res.translatedText);
      toast('تمت الترجمة', 'تم خصم 3 نقاط');
    } catch (err: any) {
      toast('خطأ', err?.message || 'تعذرت الترجمة');
    } finally {
      setTranslating(false);
    }
  };

  return (
    <article className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="mb-2 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
          {String(post.userId).charAt(0)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">مستخدم #{post.userId}</p>
          <p className="text-xs text-muted-foreground">
            {post.createdAt ? new Date(post.createdAt).toLocaleString('ar') : ''}
            {post.isReel ? ' • ريلز' : ''}
          </p>
        </div>
      </div>

      {post.content ? <p className="whitespace-pre-wrap text-sm leading-6">{post.content}</p> : null}
      {translated ? (
        <p className="mt-2 rounded-lg bg-accent p-3 text-sm leading-6 text-accent-foreground">
          {translated}
        </p>
      ) : null}

      {post.mediaUrl ? (
        post.mediaType === 'video' ? (
          <video src={post.mediaUrl} controls className="mt-3 max-h-[480px] w-full rounded-xl bg-black object-contain" />
        ) : (
          <img src={post.mediaUrl} alt="" className="mt-3 max-h-[480px] w-full rounded-xl object-cover" />
        )
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <button
          type="button"
          onClick={() => onLike(post)}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Heart className="h-4 w-4" />
          {post.likesCount} إعجاب
        </button>
        <button
          type="button"
          onClick={toggleComments}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <MessageCircle className="h-4 w-4" />
          {post.commentsCount} تعليقات
        </button>
        {post.content ? (
          <span className="ms-auto flex items-center gap-1">
            <select
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
              aria-label="لغة الترجمة"
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs outline-none"
            >
              <option value="en">English</option>
              <option value="ar">العربية</option>
            </select>
            <button
              type="button"
              onClick={handleTranslate}
              disabled={translating}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-input px-2 text-xs font-medium transition-colors hover:bg-accent disabled:opacity-50"
            >
              <Languages className="h-3.5 w-3.5" />
              {translating ? 'جارٍ الترجمة...' : 'ترجمة (3 نقاط)'}
            </button>
          </span>
        ) : null}
      </div>

      {showComments ? (
        <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
          {commentsLoading ? (
            <p className="text-sm text-muted-foreground">جارٍ تحميل التعليقات...</p>
          ) : comments.length === 0 ? (
            <p className="text-sm text-muted-foreground">لا توجد تعليقات بعد — كن أول من يعلّق</p>
          ) : (
            comments.map((c) => (
              <div key={c.id} className="rounded-lg bg-accent/60 px-3 py-2">
                <p className="text-xs font-semibold">مستخدم #{c.userId}</p>
                <p className="text-sm">{c.content}</p>
              </div>
            ))
          )}
          <form onSubmit={submitComment} className="flex gap-2">
            <input
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="اكتب تعليقاً..."
              className={inputClass}
            />
            <button
              type="submit"
              disabled={commenting || !commentText.trim()}
              aria-label="إرسال التعليق"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : null}
    </article>
  );
};

const Home: React.FC = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [content, setContent] = useState('');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [isReel, setIsReel] = useState(false);
  const [posting, setPosting] = useState(false);

  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [generating, setGenerating] = useState(false);
  const [showAi, setShowAi] = useState(false);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get('/posts');
      setPosts(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err?.message || 'تعذر تحميل المنشورات');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && !mediaFile) {
      toast('تنبيه', 'اكتب نصاً أو أرفق وسائط أولاً');
      return;
    }
    setPosting(true);
    try {
      const formData = new FormData();
      formData.append('content', content.trim());
      formData.append('isReel', String(isReel));
      if (mediaFile) formData.append('media', mediaFile);
      const created = await api.upload('/posts', formData);
      setPosts((prev) => [created, ...prev]);
      setContent('');
      setMediaFile(null);
      setIsReel(false);
      toast('تم النشر', 'تم نشر منشورك بنجاح');
    } catch (err: any) {
      toast('خطأ', err?.message || 'تعذر نشر المنشور');
    } finally {
      setPosting(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setGenerating(true);
    setAiResult('');
    try {
      const res = await api.post('/generate-post', { prompt: aiPrompt.trim() });
      const text = typeof res.post === 'string' ? res.post : res.post?.content || '';
      setAiResult(text);
      toast('تم التوليد', 'تم خصم 5 نقاط');
    } catch (err: any) {
      toast('خطأ', err?.message || 'تعذر توليد المنشور');
    } finally {
      setGenerating(false);
    }
  };

  const handleLike = async (post: Post) => {
    try {
      const res = await api.post(`/posts/${post.id}/like`);
      const liked = res?.liked;
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? { ...p, likesCount: Math.max(0, (p.likesCount || 0) + (liked ? 1 : -1)) }
            : p,
        ),
      );
    } catch (err: any) {
      toast('خطأ', err?.message || 'تعذر تسجيل الإعجاب');
    }
  };

  return (
    <div className="flex flex-col gap-4 pb-4">
      <h1 className="text-2xl font-bold">الرئيسية</h1>

      {/* منشئ المنشورات */}
      <form onSubmit={handlePost} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
            {user?.avatar ? (
              <img src={user.avatar} alt="" className="h-full w-full rounded-full object-cover" />
            ) : (
              (user?.fullName || user?.username || '?').charAt(0).toUpperCase()
            )}
          </span>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="ما الذي تفكر فيه؟"
            rows={3}
            className={`${inputClass} resize-none`}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-input px-3 py-1.5 text-sm transition-colors hover:bg-accent">
            <ImagePlus className="h-4 w-4" />
            صورة / فيديو
            <input
              type="file"
              accept="image/*,video/*"
              className="hidden"
              onChange={(e) => setMediaFile(e.target.files?.[0] || null)}
            />
          </label>
          {mediaFile ? (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              {mediaFile.type.startsWith('video/') ? <Video className="h-3.5 w-3.5" /> : <ImagePlus className="h-3.5 w-3.5" />}
              {mediaFile.name}
              <button type="button" onClick={() => setMediaFile(null)} className="text-destructive hover:underline">
                إزالة
              </button>
            </span>
          ) : null}
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-sm">
            <input
              type="checkbox"
              checked={isReel}
              onChange={(e) => setIsReel(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            نشر كريلز
          </label>
          <button
            type="submit"
            disabled={posting}
            className="ms-auto inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {posting ? 'جارٍ النشر...' : 'نشر'}
          </button>
        </div>
      </form>

      {/* مولّد المنشورات بالذكاء الاصطناعي */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <button
          type="button"
          onClick={() => setShowAi((prev) => !prev)}
          className="flex w-full items-center gap-2 text-start text-sm font-semibold"
        >
          <Sparkles className="h-4 w-4 text-yellow-500" />
          توليد منشور بالذكاء الاصطناعي (5 نقاط)
          <span className="ms-auto text-xs text-muted-foreground">{showAi ? 'إخفاء' : 'عرض'}</span>
        </button>
        {showAi ? (
          <form onSubmit={handleGenerate} className="mt-3 flex flex-col gap-2">
            <input
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="عن ماذا تريد أن يكتب المنشور؟ مثال: فوائد القراءة اليومية"
              className={inputClass}
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={generating || !aiPrompt.trim()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                {generating ? 'جارٍ التوليد...' : 'توليد'}
              </button>
              {aiResult ? (
                <button
                  type="button"
                  onClick={() => {
                    setContent(aiResult);
                    toast('تم', 'تم وضع النص المولّد في منشئ المنشورات');
                  }}
                  className="inline-flex h-9 items-center rounded-lg border border-input px-4 text-sm font-medium transition-colors hover:bg-accent"
                >
                  استخدام هذا النص
                </button>
              ) : null}
            </div>
            {aiResult ? (
              <p className="rounded-lg bg-accent p-3 text-sm leading-6">{aiResult}</p>
            ) : null}
          </form>
        ) : null}
      </div>

      {/* الخلاصة */}
      {loading ? (
        <div className="flex justify-center py-10">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
          <button type="button" onClick={loadPosts} className="ms-3 font-semibold underline">
            إعادة المحاولة
          </button>
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          لا توجد منشورات بعد — كن أول من ينشر!
        </div>
      ) : (
        posts.map((post) => <PostCard key={post.id} post={post} onLike={handleLike} />)
      )}
    </div>
  );
};

export default Home;
