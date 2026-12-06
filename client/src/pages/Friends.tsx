import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, UserMinus, UserPlus, Users } from 'lucide-react';
import { api } from '@/lib/api';
import type { User } from '@shared/schema';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/components/ui/Toaster';

const inputClass =
  'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring';

const UserRow: React.FC<{
  user: User;
  isFollowing: boolean;
  onFollow: (id: number) => void;
  onUnfollow: (id: number) => void;
}> = ({ user, isFollowing, onFollow, onUnfollow }) => (
  <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5">
    <Link to={`/profile/${user.id}`} className="flex min-w-0 flex-1 items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-sm font-bold text-primary-foreground">
        {user.avatar ? (
          <img src={user.avatar} alt={user.username} className="h-full w-full object-cover" />
        ) : (
          (user.fullName || user.username).charAt(0).toUpperCase()
        )}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{user.fullName || user.username}</span>
        <span className="block truncate text-xs text-muted-foreground">@{user.username}</span>
      </span>
    </Link>
    {isFollowing ? (
      <button
        type="button"
        onClick={() => onUnfollow(user.id)}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-input px-3 text-sm font-medium transition-colors hover:bg-destructive hover:text-destructive-foreground"
      >
        <UserMinus className="h-4 w-4" />
        إلغاء المتابعة
      </button>
    ) : (
      <button
        type="button"
        onClick={() => onFollow(user.id)}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
      >
        <UserPlus className="h-4 w-4" />
        متابعة
      </button>
    )}
  </div>
);

const Friends: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [searchId, setSearchId] = useState('');
  const [foundUser, setFoundUser] = useState<User | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const [followers, setFollowers] = useState<User[]>([]);
  const [following, setFollowing] = useState<User[]>([]);
  const [listsLoading, setListsLoading] = useState(true);
  const [listsError, setListsError] = useState('');

  const loadLists = useCallback(async () => {
    if (!currentUser) return;
    setListsLoading(true);
    setListsError('');
    try {
      const [followersData, followingData] = await Promise.all([
        api.get(`/followers/${currentUser.id}`),
        api.get(`/following/${currentUser.id}`),
      ]);
      setFollowers(Array.isArray(followersData) ? followersData : []);
      setFollowing(Array.isArray(followingData) ? followingData : []);
    } catch (err: any) {
      setListsError(err?.message || 'تعذر تحميل قوائم المتابعة');
    } finally {
      setListsLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    loadLists();
  }, [loadLists]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = parseInt(searchId, 10);
    if (Number.isNaN(id)) {
      setSearchError('أدخل رقم مستخدم صحيح');
      return;
    }
    setSearching(true);
    setSearchError('');
    setFoundUser(null);
    try {
      const data = await api.get(`/users/${id}`);
      setFoundUser(data);
    } catch (err: any) {
      setSearchError(err?.message || 'المستخدم غير موجود');
    } finally {
      setSearching(false);
    }
  };

  const handleFollow = async (id: number) => {
    try {
      await api.post(`/follow/${id}`);
      toast('تمت المتابعة', 'أصبحت تتابع هذا المستخدم');
      loadLists();
    } catch (err: any) {
      toast('خطأ', err?.message || 'تعذرت المتابعة');
    }
  };

  const handleUnfollow = async (id: number) => {
    try {
      await api.delete(`/follow/${id}`);
      toast('تم', 'تم إلغاء المتابعة');
      loadLists();
    } catch (err: any) {
      toast('خطأ', err?.message || 'تعذر إلغاء المتابعة');
    }
  };

  const isFollowing = (id: number) => following.some((u) => u.id === id);

  return (
    <div className="flex flex-col gap-4 pb-4">
      <h1 className="flex items-center gap-2 text-2xl font-bold">
        <Users className="h-6 w-6 text-primary" />
        الأصدقاء
      </h1>

      {/* البحث عن مستخدم */}
      <form
        onSubmit={handleSearch}
        className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm"
      >
        <h2 className="text-base font-semibold">البحث عن مستخدم برقمه</h2>
        <div className="flex gap-2">
          <input
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
            placeholder="مثال: 5"
            inputMode="numeric"
            className={inputClass}
          />
          <button
            type="submit"
            disabled={searching}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <Search className="h-4 w-4" />
            {searching ? 'جارٍ البحث...' : 'بحث'}
          </button>
        </div>
        {searchError ? <p className="text-sm text-destructive">{searchError}</p> : null}
        {foundUser ? (
          <UserRow
            user={foundUser}
            isFollowing={isFollowing(foundUser.id)}
            onFollow={handleFollow}
            onUnfollow={handleUnfollow}
          />
        ) : null}
      </form>

      {/* المتابعون والمتابَعون */}
      {listsLoading ? (
        <div className="flex justify-center py-10">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
        </div>
      ) : listsError ? (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {listsError}
          <button type="button" onClick={loadLists} className="ms-3 font-semibold underline">
            إعادة المحاولة
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 shadow-sm">
            <h2 className="text-base font-semibold">المتابعون ({followers.length})</h2>
            {followers.length === 0 ? (
              <p className="text-sm text-muted-foreground">لا يوجد متابعون بعد</p>
            ) : (
              followers.map((u) => (
                <UserRow
                  key={u.id}
                  user={u}
                  isFollowing={isFollowing(u.id)}
                  onFollow={handleFollow}
                  onUnfollow={handleUnfollow}
                />
              ))
            )}
          </section>

          <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 shadow-sm">
            <h2 className="text-base font-semibold">أتابعهم ({following.length})</h2>
            {following.length === 0 ? (
              <p className="text-sm text-muted-foreground">أنت لا تتابع أحداً بعد</p>
            ) : (
              following.map((u) => (
                <UserRow
                  key={u.id}
                  user={u}
                  isFollowing
                  onFollow={handleFollow}
                  onUnfollow={handleUnfollow}
                />
              ))
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default Friends;
