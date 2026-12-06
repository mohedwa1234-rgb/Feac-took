import React, { useEffect, useState } from 'react';
import { Clapperboard, Heart, MessageCircle } from 'lucide-react';
import { api } from '@/lib/api';
import type { Post } from '@shared/schema';
import { toast } from '@/components/ui/Toaster';

const Reels: React.FC = () => {
  const [reels, setReels] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReels = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get('/reels');
      setReels(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err?.message || 'تعذر تحميل الريلز');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReels();
  }, []);

  const handleLike = async (reel: Post) => {
    try {
      const res = await api.post(`/posts/${reel.id}/like`);
      const liked = res?.liked;
      setReels((prev) =>
        prev.map((r) =>
          r.id === reel.id
            ? { ...r, likesCount: Math.max(0, (r.likesCount || 0) + (liked ? 1 : -1)) }
            : r,
        ),
      );
    } catch (err: any) {
      toast('خطأ', err?.message || 'تعذر تسجيل الإعجاب');
    }
  };

  return (
    <div className="flex flex-col gap-4 pb-4">
      <h1 className="flex items-center gap-2 text-2xl font-bold">
        <Clapperboard className="h-6 w-6 text-primary" />
        ريلز
      </h1>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
          <button type="button" onClick={loadReels} className="ms-3 font-semibold underline">
            إعادة المحاولة
          </button>
        </div>
      ) : reels.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          لا توجد ريلز بعد — انشر فيديو كريلز من الصفحة الرئيسية!
        </div>
      ) : (
        <div className="flex flex-col items-center gap-6">
          {reels.map((reel) => (
            <article
              key={reel.id}
              className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
            >
              {reel.mediaUrl ? (
                <video
                  src={reel.mediaUrl}
                  controls
                  loop
                  playsInline
                  className="aspect-[9/16] max-h-[70vh] w-full bg-black object-contain"
                />
              ) : (
                <div className="flex aspect-[9/16] max-h-[70vh] w-full items-center justify-center bg-muted text-sm text-muted-foreground">
                  لا يوجد فيديو لهذا الريلز
                </div>
              )}
              <div className="p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                    {String(reel.userId).charAt(0)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">مستخدم #{reel.userId}</p>
                    <p className="text-xs text-muted-foreground">
                      {reel.createdAt ? new Date(reel.createdAt).toLocaleString('ar') : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleLike(reel)}
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    <Heart className="h-4 w-4" />
                    {reel.likesCount}
                  </button>
                  <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MessageCircle className="h-4 w-4" />
                    {reel.commentsCount}
                  </span>
                </div>
                {reel.content ? (
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{reel.content}</p>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default Reels;
