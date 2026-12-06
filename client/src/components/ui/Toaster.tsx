import React, { useCallback, useEffect, useState } from 'react';
import * as ToastPrimitive from '@radix-ui/react-toast';
import { X } from 'lucide-react';

interface ToastItem {
  id: number;
  title: string;
  description?: string;
}

type ToastListener = (item: ToastItem) => void;

const listeners = new Set<ToastListener>();

/**
 * عرض إشعار من أي مكان في التطبيق.
 * مثال: toast('تم النشر', 'تم نشر منشورك بنجاح')
 */
export function toast(title: string, description?: string) {
  const item: ToastItem = { id: Date.now() + Math.random(), title, description };
  listeners.forEach((listener) => listener(item));
}

export const Toaster: React.FC = () => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((item: ToastItem) => {
    setToasts((prev) => [...prev, item]);
  }, []);

  useEffect(() => {
    listeners.add(pushToast);
    return () => {
      listeners.delete(pushToast);
    };
  }, [pushToast]);

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastPrimitive.Provider swipeDirection="up" duration={4000}>
      {toasts.map((item) => (
        <ToastPrimitive.Root
          key={item.id}
          open
          onOpenChange={(open) => {
            if (!open) removeToast(item.id);
          }}
          className="grid grid-cols-[auto_max-content] items-start gap-x-4 rounded-lg border border-border bg-popover p-4 text-popover-foreground shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-80 data-[state=open]:slide-in-from-bottom-full"
        >
          <div className="flex flex-col gap-1">
            <ToastPrimitive.Title className="text-sm font-semibold">
              {item.title}
            </ToastPrimitive.Title>
            {item.description ? (
              <ToastPrimitive.Description className="text-sm text-muted-foreground">
                {item.description}
              </ToastPrimitive.Description>
            ) : null}
          </div>
          <ToastPrimitive.Close
            aria-label="إغلاق"
            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </ToastPrimitive.Close>
        </ToastPrimitive.Root>
      ))}
      <ToastPrimitive.Viewport className="fixed bottom-4 left-4 z-[100] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 outline-none" />
    </ToastPrimitive.Provider>
  );
};

export default Toaster;
