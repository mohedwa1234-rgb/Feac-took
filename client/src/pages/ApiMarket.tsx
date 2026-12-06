import React, { useCallback, useEffect, useState } from 'react';
import { Coins, KeyRound, Plus, Receipt, Store, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import type { GroqKey, Transaction } from '@shared/schema';
import { toast } from '@/components/ui/Toaster';

const inputClass =
  'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring';

interface CreditsInfo {
  callPerMinute?: string;
  videoDubbing?: string;
  translation?: string;
  freeKey?: string;
  paidKey?: string;
  [key: string]: string | undefined;
}

const ApiMarket: React.FC = () => {
  const [keys, setKeys] = useState<GroqKey[]>([]);
  const [keysLoading, setKeysLoading] = useState(true);
  const [keysError, setKeysError] = useState('');

  const [name, setName] = useState('');
  const [type, setType] = useState<'free' | 'paid'>('free');
  const [keyValue, setKeyValue] = useState('');
  const [adding, setAdding] = useState(false);

  const [credits, setCredits] = useState<number | null>(null);
  const [creditsInfo, setCreditsInfo] = useState<CreditsInfo | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [creditsLoading, setCreditsLoading] = useState(true);

  const loadKeys = useCallback(async () => {
    setKeysLoading(true);
    setKeysError('');
    try {
      const data = await api.get('/groq-keys');
      setKeys(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setKeysError(err?.message || 'تعذر تحميل المفاتيح');
    } finally {
      setKeysLoading(false);
    }
  }, []);

  const loadCredits = useCallback(async () => {
    setCreditsLoading(true);
    try {
      const [creditsData, infoData, txData] = await Promise.all([
        api.get('/credits'),
        api.get('/credits-info'),
        api.get('/transactions'),
      ]);
      setCredits(typeof creditsData?.credits === 'number' ? creditsData.credits : null);
      setCreditsInfo(infoData);
      setTransactions(Array.isArray(txData) ? txData : []);
    } catch (err: any) {
      toast('خطأ', err?.message || 'تعذر تحميل بيانات النقاط');
    } finally {
      setCreditsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadKeys();
    loadCredits();
  }, [loadKeys, loadCredits]);

  const handleAddKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !keyValue.trim()) {
      toast('تنبيه', 'أدخل اسم المفتاح وقيمته');
      return;
    }
    setAdding(true);
    try {
      const created = await api.post('/groq-keys', {
        name: name.trim(),
        type,
        key: keyValue.trim(),
      });
      setKeys((prev) => [created, ...prev]);
      setName('');
      setKeyValue('');
      toast('تمت الإضافة', type === 'free' ? 'أُضيف المفتاح المجاني (+400 نقطة)' : 'أُضيف المفتاح المدفوع (+2000 نقطة)');
      loadCredits();
    } catch (err: any) {
      toast('خطأ', err?.message || 'تعذرت إضافة المفتاح');
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteKey = async (id: number) => {
    if (!window.confirm('هل تريد تعطيل هذا المفتاح؟')) return;
    try {
      await api.delete(`/groq-keys/${id}`);
      setKeys((prev) => prev.filter((k) => k.id !== id));
      toast('تم', 'تم تعطيل المفتاح');
    } catch (err: any) {
      toast('خطأ', err?.message || 'تعذر تعطيل المفتاح');
    }
  };

  return (
    <div className="flex flex-col gap-4 pb-4">
      <h1 className="flex items-center gap-2 text-2xl font-bold">
        <Store className="h-6 w-6 text-primary" />
        سوق API
      </h1>

      {/* رصيد النقاط */}
      <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
          <Coins className="h-5 w-5 text-yellow-500" />
          رصيد النقاط
        </h2>
        {creditsLoading ? (
          <p className="text-sm text-muted-foreground">جارٍ التحميل...</p>
        ) : (
          <>
            <p className="text-3xl font-bold">{credits ?? 0} نقطة</p>
            {creditsInfo ? (
              <ul className="mt-3 flex flex-col gap-1 text-sm text-muted-foreground">
                {Object.values(creditsInfo).map((line, i) => (
                  <li key={i}>• {line}</li>
                ))}
              </ul>
            ) : null}
          </>
        )}
      </section>

      {/* إضافة مفتاح Groq */}
      <form
        onSubmit={handleAddKey}
        className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm"
      >
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <KeyRound className="h-5 w-5 text-primary" />
          إضافة مفتاح Groq
        </h2>
        <p className="text-xs text-muted-foreground">
          المفتاح المجاني يمنحك +400 نقطة، والمدفوع +2000 نقطة — بحد أقصى 10 مفاتيح.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="اسم المفتاح"
            className={inputClass}
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as 'free' | 'paid')}
            aria-label="نوع المفتاح"
            className={inputClass}
          >
            <option value="free">مجاني (+400 نقطة)</option>
            <option value="paid">مدفوع (+2000 نقطة)</option>
          </select>
        </div>
        <input
          value={keyValue}
          onChange={(e) => setKeyValue(e.target.value)}
          placeholder="gsk_..."
          dir="ltr"
          className={inputClass}
        />
        <button
          type="submit"
          disabled={adding}
          className="inline-flex h-10 w-fit items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          {adding ? 'جارٍ الإضافة...' : 'إضافة المفتاح'}
        </button>
      </form>

      {/* قائمة المفاتيح */}
      <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="text-base font-semibold">مفاتيحي ({keys.length}/10)</h2>
        {keysLoading ? (
          <p className="text-sm text-muted-foreground">جارٍ التحميل...</p>
        ) : keysError ? (
          <p className="text-sm text-destructive">{keysError}</p>
        ) : keys.length === 0 ? (
          <p className="text-sm text-muted-foreground">لا توجد مفاتيح بعد — أضف أول مفتاح Groq</p>
        ) : (
          keys.map((k) => (
            <div
              key={k.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-border px-3 py-2.5"
            >
              <KeyRound className="h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{k.name}</p>
                <p className="text-xs text-muted-foreground">
                  {k.type === 'free' ? 'مجاني' : 'مدفوع'} • {k.points} نقطة • {k.usageCount} استخدام •{' '}
                  {k.isActive ? 'نشط' : 'معطّل'}
                  {k.expiresAt ? ` • ينتهي ${new Date(k.expiresAt).toLocaleDateString('ar')}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteKey(k.id)}
                aria-label="تعطيل المفتاح"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-input text-destructive transition-colors hover:bg-destructive hover:text-destructive-foreground"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </section>

      {/* سجل المعاملات */}
      <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Receipt className="h-5 w-5 text-primary" />
          سجل المعاملات
        </h2>
        {creditsLoading ? (
          <p className="text-sm text-muted-foreground">جارٍ التحميل...</p>
        ) : transactions.length === 0 ? (
          <p className="text-sm text-muted-foreground">لا توجد معاملات بعد</p>
        ) : (
          transactions.map((tx) => (
            <div
              key={tx.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5 text-sm"
            >
              <div className="min-w-0">
                <p className="font-medium">{tx.type}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {tx.description || '—'} •{' '}
                  {tx.createdAt ? new Date(tx.createdAt).toLocaleString('ar') : ''}
                </p>
              </div>
              <span className={`shrink-0 font-bold ${tx.amount >= 0 ? 'text-green-500' : 'text-destructive'}`}>
                {tx.amount >= 0 ? '+' : ''}
                {tx.amount}
              </span>
            </div>
          ))
        )}
      </section>
    </div>
  );
};

export default ApiMarket;
