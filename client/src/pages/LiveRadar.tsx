import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Clapperboard, Smile, Video } from 'lucide-react';
import { api } from '@/lib/api';
import type { Notification, VideoDubbingJob } from '@shared/schema';
import { toast } from '@/components/ui/Toaster';

const inputClass =
  'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring';

const statusLabel: Record<string, string> = {
  pending: 'قيد الانتظار',
  processing: 'جارٍ المعالجة',
  completed: 'مكتمل',
  failed: 'فشل',
};

const LiveRadar: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notifLoading, setNotifLoading] = useState(true);
  const [notifError, setNotifError] = useState('');

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [targetLanguage, setTargetLanguage] = useState('ar');
  const [dubbing, setDubbing] = useState(false);
  const [jobs, setJobs] = useState<VideoDubbingJob[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);

  const [sentimentText, setSentimentText] = useState('');
  const [sentimentResult, setSentimentResult] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const loadNotifications = useCallback(async () => {
    setNotifLoading(true);
    setNotifError('');
    try {
      const data = await api.get('/notifications');
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setNotifError(err?.message || 'تعذر تحميل الإشعارات');
    } finally {
      setNotifLoading(false);
    }
  }, []);

  const loadJobs = useCallback(async () => {
    setJobsLoading(true);
    try {
      const data = await api.get('/dub-jobs');
      setJobs(Array.isArray(data) ? data : []);
    } catch (err: any) {
      toast('خطأ', err?.message || 'تعذر تحميل مهام الدبلجة');
    } finally {
      setJobsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    loadJobs();
  }, [loadNotifications, loadJobs]);

  const handleMarkRead = async (id: number) => {
    try {
      await api.post(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    } catch (err: any) {
      toast('خطأ', err?.message || 'تعذر تحديث الإشعار');
    }
  };

  const handleDub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoFile) {
      toast('تنبيه', 'اختر ملف فيديو أولاً');
      return;
    }
    setDubbing(true);
    try {
      const formData = new FormData();
      formData.append('video', videoFile);
      formData.append('targetLanguage', targetLanguage);
      const res = await api.upload('/dub-video', formData);
      toast('تم الاستلام', res?.message || 'تم استلام الفيديو وجاري معالجته (10 نقاط)');
      setVideoFile(null);
      loadJobs();
    } catch (err: any) {
      toast('خطأ', err?.message || 'تعذرت دبلجة الفيديو');
    } finally {
      setDubbing(false);
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sentimentText.trim()) return;
    setAnalyzing(true);
    setSentimentResult(null);
    try {
      const res = await api.post('/analyze-sentiment', { text: sentimentText.trim() });
      const value =
        typeof res.sentiment === 'string' ? res.sentiment : JSON.stringify(res.sentiment);
      setSentimentResult(value);
      toast('تم التحليل', 'تم خصم نقطتين');
    } catch (err: any) {
      toast('خطأ', err?.message || 'تعذر تحليل المشاعر');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 pb-4">
      <h1 className="flex items-center gap-2 text-2xl font-bold">
        <Bell className="h-6 w-6 text-primary" />
        الرادار الحي
      </h1>

      {/* الإشعارات */}
      <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="text-base font-semibold">الإشعارات ({notifications.filter((n) => !n.isRead).length} غير مقروءة)</h2>
        {notifLoading ? (
          <p className="text-sm text-muted-foreground">جارٍ التحميل...</p>
        ) : notifError ? (
          <p className="text-sm text-destructive">{notifError}</p>
        ) : notifications.length === 0 ? (
          <p className="text-sm text-muted-foreground">لا توجد إشعارات</p>
        ) : (
          notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => handleMarkRead(n.id)}
              className={`rounded-xl border px-3 py-2.5 text-start text-sm transition-colors hover:bg-accent ${
                n.isRead ? 'border-border opacity-70' : 'border-primary/40 bg-primary/5'
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-medium">{n.type}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {n.createdAt ? new Date(n.createdAt).toLocaleString('ar') : ''}
                </span>
              </span>
              {n.content ? <span className="mt-1 block text-muted-foreground">{n.content}</span> : null}
              {!n.isRead ? <span className="mt-1 block text-xs text-primary">اضغط لتعليمها كمقروءة</span> : null}
            </button>
          ))
        )}
      </section>

      {/* دبلجة الفيديو */}
      <form
        onSubmit={handleDub}
        className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm"
      >
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Clapperboard className="h-5 w-5 text-primary" />
          دبلجة فيديو بالذكاء الاصطناعي (10 نقاط)
        </h2>
        <label className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-full border border-input px-3 py-1.5 text-sm transition-colors hover:bg-accent">
          <Video className="h-4 w-4" />
          {videoFile ? videoFile.name : 'اختر ملف فيديو'}
          <input
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="dub-lang" className="text-sm font-medium">
            اللغة الهدف:
          </label>
          <select
            id="dub-lang"
            value={targetLanguage}
            onChange={(e) => setTargetLanguage(e.target.value)}
            className="h-9 rounded-lg border border-input bg-background px-2 text-sm outline-none"
          >
            <option value="ar">العربية</option>
            <option value="en">English</option>
          </select>
          <button
            type="submit"
            disabled={dubbing || !videoFile}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <Clapperboard className="h-4 w-4" />
            {dubbing ? 'جارٍ الإرسال...' : 'ابدأ الدبلجة'}
          </button>
        </div>
      </form>

      {/* مهام الدبلجة */}
      <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">مهام الدبلجة</h2>
          <button type="button" onClick={loadJobs} className="text-xs font-medium text-primary hover:underline">
            تحديث
          </button>
        </div>
        {jobsLoading ? (
          <p className="text-sm text-muted-foreground">جارٍ التحميل...</p>
        ) : jobs.length === 0 ? (
          <p className="text-sm text-muted-foreground">لا توجد مهام دبلجة بعد</p>
        ) : (
          jobs.map((job) => (
            <div
              key={job.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-border px-3 py-2.5 text-sm"
            >
              <Video className="h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="truncate" dir="ltr">
                  {job.videoUrl}
                </p>
                <p className="text-xs text-muted-foreground">
                  اللغة: {job.targetLanguage} • التكلفة: {job.cost} نقاط •{' '}
                  {job.createdAt ? new Date(job.createdAt).toLocaleString('ar') : ''}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-xs font-medium">
                {statusLabel[job.status] || job.status}
              </span>
              {job.resultUrl ? (
                <a
                  href={job.resultUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 text-xs font-semibold text-primary hover:underline"
                >
                  تحميل النتيجة
                </a>
              ) : null}
            </div>
          ))
        )}
      </section>

      {/* تحليل المشاعر */}
      <form
        onSubmit={handleAnalyze}
        className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm"
      >
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Smile className="h-5 w-5 text-primary" />
          تحليل المشاعر (نقطتان)
        </h2>
        <textarea
          value={sentimentText}
          onChange={(e) => setSentimentText(e.target.value)}
          placeholder="اكتب نصاً لتحليل مشاعره..."
          rows={3}
          className={`${inputClass} resize-none`}
        />
        <button
          type="submit"
          disabled={analyzing || !sentimentText.trim()}
          className="inline-flex h-10 w-fit items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <Smile className="h-4 w-4" />
          {analyzing ? 'جارٍ التحليل...' : 'تحليل المشاعر'}
        </button>
        {sentimentResult ? (
          <p className="rounded-lg bg-accent p-3 text-sm leading-6">{sentimentResult}</p>
        ) : null}
      </form>
    </div>
  );
};

export default LiveRadar;
