import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ImagePlus, Pencil, Save, X } from 'lucide-react';
import { api } from '@/lib/api';
import { API_BASE_URL } from '@/lib/constants';
import type { User } from '@shared/schema';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/components/ui/Toaster';

const inputClass =
  'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring';

const Profile: React.FC = () => {
  const { userId } = useParams<{ userId?: string }>();
  const { user: currentUser, updateUser } = useAuth();
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const targetId = userId ? parseInt(userId, 10) : currentUser?.id;
  const isOwnProfile = currentUser?.id === targetId;

  const loadProfile = useCallback(async () => {
    if (!targetId) return;
    setLoading(true);
    setError('');
    try {
      const data = await api.get(`/users/${targetId}`);
      setProfile(data);
      setFullName(data.fullName || '');
      setBio(data.bio || '');
    } catch (err: any) {
      setError(err?.message || 'تعذر تحميل الملف الشخصي');
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, [targetId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('fullName', fullName.trim());
      formData.append('bio', bio.trim());
      if (avatarFile) formData.append('avatar', avatarFile);
      if (coverFile) formData.append('cover', coverFile);

      const res = await fetch(`${API_BASE_URL}/users/profile`, {
        method: 'PUT',
        credentials: 'include',
        body: formData,
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.message || 'تعذر حفظ التعديلات');
      }
      const data = await res.json();
      const updated: User = data.user;
      setProfile(updated);
      updateUser({
        fullName: updated.fullName ?? undefined,
        avatar: updated.avatar ?? undefined,
      });
      setAvatarFile(null);
      setCoverFile(null);
      setEditing(false);
      toast('تم الحفظ', 'تم تحديث ملفك الشخصي بنجاح');
    } catch (err: any) {
      toast('خطأ', err?.message || 'تعذر حفظ التعديلات');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
        {error || 'المستخدم غير موجود'}
        <button type="button" onClick={loadProfile} className="ms-3 font-semibold underline">
          إعادة المحاولة
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 pb-4">
      {/* الغلاف */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="h-44 w-full bg-gradient-to-l from-primary/70 via-primary/40 to-secondary sm:h-56">
          {profile.coverPhoto ? (
            <img src={profile.coverPhoto} alt="غلاف" className="h-full w-full object-cover" />
          ) : null}
        </div>

        <div className="px-4 pb-4 sm:px-6">
          <div className="-mt-10 mb-3 flex items-end justify-between">
            <span className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-4 border-card bg-primary text-2xl font-bold text-primary-foreground">
              {profile.avatar ? (
                <img src={profile.avatar} alt={profile.username} className="h-full w-full object-cover" />
              ) : (
                (profile.fullName || profile.username).charAt(0).toUpperCase()
              )}
            </span>
            {isOwnProfile && !editing ? (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                <Pencil className="h-4 w-4" />
                تعديل الملف الشخصي
              </button>
            ) : null}
          </div>

          <h1 className="text-xl font-bold">{profile.fullName || profile.username}</h1>
          <p className="text-sm text-muted-foreground">@{profile.username}</p>
          {profile.bio ? <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{profile.bio}</p> : null}

          <div className="mt-3 flex gap-4 text-sm">
            <span>
              <strong>{profile.followersCount ?? 0}</strong>{' '}
              <span className="text-muted-foreground">متابع</span>
            </span>
            <span>
              <strong>{profile.followingCount ?? 0}</strong>{' '}
              <span className="text-muted-foreground">يتابع</span>
            </span>
            <span>
              <strong>{profile.credits ?? 0}</strong>{' '}
              <span className="text-muted-foreground">نقطة</span>
            </span>
          </div>
        </div>
      </div>

      {/* نموذج التعديل */}
      {isOwnProfile && editing ? (
        <form
          onSubmit={handleSave}
          className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm"
        >
          <h2 className="text-base font-semibold">تعديل الملف الشخصي</h2>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-fullname" className="text-sm font-medium">
              الاسم الكامل
            </label>
            <input
              id="profile-fullname"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-bio" className="text-sm font-medium">
              النبذة التعريفية
            </label>
            <textarea
              id="profile-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              placeholder="اكتب نبذة قصيرة عنك..."
              className={`${inputClass} resize-none`}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-input px-3 py-1.5 text-sm transition-colors hover:bg-accent">
              <ImagePlus className="h-4 w-4" />
              {avatarFile ? avatarFile.name : 'صورة شخصية'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
              />
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-input px-3 py-1.5 text-sm transition-colors hover:bg-accent">
              <ImagePlus className="h-4 w-4" />
              {coverFile ? coverFile.name : 'صورة غلاف'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? 'جارٍ الحفظ...' : 'حفظ التعديلات'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setFullName(profile.fullName || '');
                setBio(profile.bio || '');
                setAvatarFile(null);
                setCoverFile(null);
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-input px-4 text-sm font-medium transition-colors hover:bg-accent"
            >
              <X className="h-4 w-4" />
              إلغاء
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
};

export default Profile;
