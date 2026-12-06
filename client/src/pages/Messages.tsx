import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send } from 'lucide-react';
import { api } from '@/lib/api';
import type { Message, User } from '@shared/schema';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/lib/socket';
import { toast } from '@/components/ui/Toaster';

const inputClass =
  'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring';

const Messages: React.FC = () => {
  const { user: currentUser } = useAuth();
  const { socket, onlineUsers } = useSocket();
  const [peerId, setPeerId] = useState('');
  const [peer, setPeer] = useState<User | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // استقبال الرسائل الواردة لحظياً عبر السوكيت
  useEffect(() => {
    if (!socket) return;
    const handler = (msg: Message) => {
      if (!peerId) return;
      const other = parseInt(peerId, 10);
      if (msg.senderId === other || msg.receiverId === other) {
        setMessages((prev) => [...prev, msg]);
      }
    };
    socket.on('receive-message', handler);
    return () => {
      socket.off('receive-message', handler);
    };
  }, [socket, peerId]);

  const openConversation = async (id: number) => {
    setLoading(true);
    setError('');
    setPeer(null);
    setMessages([]);
    try {
      const [userData, msgs] = await Promise.all([
        api.get(`/users/${id}`),
        api.get(`/messages/${id}`),
      ]);
      setPeer(userData);
      setMessages(Array.isArray(msgs) ? msgs : []);
    } catch (err: any) {
      setError(err?.message || 'تعذر فتح المحادثة');
    } finally {
      setLoading(false);
    }
  };

  const handleOpen = (e: React.FormEvent) => {
    e.preventDefault();
    const id = parseInt(peerId, 10);
    if (Number.isNaN(id)) {
      setError('أدخل رقم مستخدم صحيح');
      return;
    }
    if (currentUser && id === currentUser.id) {
      setError('لا يمكنك مراسلة نفسك');
      return;
    }
    openConversation(id);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !peer) return;
    setSending(true);
    try {
      const created = await api.post('/messages', {
        receiverId: peer.id,
        content: content.trim(),
      });
      setMessages((prev) => [...prev, created]);
      setContent('');
    } catch (err: any) {
      toast('خطأ', err?.message || 'تعذر إرسال الرسالة');
    } finally {
      setSending(false);
    }
  };

  const isOnline = (id: number) => onlineUsers.has(id);

  return (
    <div className="flex flex-col gap-4 pb-4">
      <h1 className="flex items-center gap-2 text-2xl font-bold">
        <MessageCircle className="h-6 w-6 text-primary" />
        الرسائل
      </h1>

      {/* اختيار المحادثة */}
      <form
        onSubmit={handleOpen}
        className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm"
      >
        <h2 className="text-base font-semibold">فتح محادثة</h2>
        <div className="flex gap-2">
          <input
            value={peerId}
            onChange={(e) => setPeerId(e.target.value)}
            placeholder="رقم المستخدم — مثال: 5"
            inputMode="numeric"
            className={inputClass}
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-10 shrink-0 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {loading ? 'جارٍ الفتح...' : 'فتح'}
          </button>
        </div>
        {onlineUsers.size > 0 ? (
          <p className="text-xs text-muted-foreground">
            متصلون الآن: {Array.from(onlineUsers).join('، ')}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">لا يظهر أي مستخدم متصلاً الآن</p>
        )}
      </form>

      {error ? (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      {/* نافذة المحادثة */}
      {peer ? (
        <section className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <header className="flex items-center gap-3 border-b border-border px-4 py-3">
            <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
              {peer.avatar ? (
                <img src={peer.avatar} alt={peer.username} className="h-full w-full rounded-full object-cover" />
              ) : (
                (peer.fullName || peer.username).charAt(0).toUpperCase()
              )}
              <span
                className={`absolute bottom-0 end-0 h-3 w-3 rounded-full border-2 border-card ${
                  isOnline(peer.id) ? 'bg-green-500' : 'bg-gray-400'
                }`}
              />
            </span>
            <div>
              <p className="text-sm font-semibold">{peer.fullName || peer.username}</p>
              <p className="text-xs text-muted-foreground">
                @{peer.username} • {isOnline(peer.id) ? 'متصل الآن' : 'غير متصل'}
              </p>
            </div>
          </header>

          <div className="flex max-h-[50vh] min-h-[240px] flex-col gap-2 overflow-y-auto p-4">
            {loading ? (
              <div className="flex justify-center py-6">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
              </div>
            ) : messages.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                لا توجد رسائل بعد — ابدأ المحادثة
              </p>
            ) : (
              messages.map((msg) => {
                const mine = currentUser ? msg.senderId === currentUser.id : false;
                return (
                  <div key={msg.id} className={`flex ${mine ? 'justify-start' : 'justify-end'}`}>
                    <div
                      className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm leading-6 ${
                        mine
                          ? 'rounded-br-sm bg-primary text-primary-foreground'
                          : 'rounded-bl-sm bg-accent text-accent-foreground'
                      }`}
                    >
                      <p>{msg.content}</p>
                      <p className="mt-1 text-[10px] opacity-70">
                        {msg.createdAt ? new Date(msg.createdAt).toLocaleString('ar') : ''}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={handleSend} className="flex gap-2 border-t border-border p-3">
            <input
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="اكتب رسالتك..."
              className={inputClass}
            />
            <button
              type="submit"
              disabled={sending || !content.trim()}
              aria-label="إرسال"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      ) : null}
    </div>
  );
};

export default Messages;
