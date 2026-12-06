import React from 'react';
import { Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Clapperboard,
  Coins,
  Home,
  Languages,
  LogOut,
  MessageCircle,
  Radar,
  Store,
  User,
  Users,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { ThemeToggle } from '@/components/ThemeToggle';

const navItems = [
  { to: '/', labelKey: 'home' as const, icon: Home, end: true },
  { to: '/reels', labelKey: 'reels' as const, icon: Clapperboard },
  { to: '/friends', labelKey: 'friends' as const, icon: Users },
  { to: '/messages', labelKey: 'messages' as const, icon: MessageCircle },
  { to: '/api-market', labelKey: 'apiMarket' as const, icon: Store },
  { to: '/live-radar', labelKey: 'liveRadar' as const, icon: Radar },
  { to: '/profile', labelKey: 'profile' as const, icon: User },
];

const Layout: React.FC = () => {
  const { user, loading, logout } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-muted border-t-primary" />
          <p className="text-sm text-muted-foreground">جارٍ التحميل...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate('/login');
    }
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-primary text-primary-foreground'
        : 'text-muted-foreground hover:bg-accent hover:text-foreground'
    }`;

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* الشريط العلوي */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-xl font-bold tracking-tight text-primary"
          >
            FaceTok
          </button>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium">
              <Coins className="h-4 w-4 text-yellow-500" />
              {user.credits} {t('credits')}
            </span>

            <button
              type="button"
              onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
              aria-label="تغيير اللغة"
              title={language === 'ar' ? 'English' : 'العربية'}
              className="inline-flex h-9 items-center gap-1 rounded-full border border-border bg-card px-3 text-sm font-medium transition-colors hover:bg-accent"
            >
              <Languages className="h-4 w-4" />
              {language === 'ar' ? 'EN' : 'ع'}
            </button>

            <ThemeToggle />

            <button
              type="button"
              onClick={handleLogout}
              aria-label={t('logout')}
              title={t('logout')}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card transition-colors hover:bg-destructive hover:text-destructive-foreground"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl gap-6 px-4 py-6">
        {/* الشريط الجانبي */}
        <aside className="hidden w-60 shrink-0 md:block">
          <nav className="sticky top-20 flex flex-col gap-1 rounded-xl border border-border bg-card p-3">
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="mb-2 flex items-center gap-3 rounded-lg px-3 py-2 text-start transition-colors hover:bg-accent"
            >
              <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-primary text-lg font-bold text-primary-foreground">
                {user.avatar ? (
                  <img src={user.avatar} alt={user.username} className="h-full w-full object-cover" />
                ) : (
                  (user.fullName || user.username).charAt(0).toUpperCase()
                )}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">
                  {user.fullName || user.username}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  @{user.username}
                </span>
              </span>
            </button>

            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
                <item.icon className="h-5 w-5 shrink-0" />
                {t(item.labelKey)}
              </NavLink>
            ))}
          </nav>
        </aside>

        {/* المحتوى */}
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>

      {/* شريط تنقل سفلي للجوال */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-border bg-background/95 py-2 backdrop-blur md:hidden">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            aria-label={t(item.labelKey)}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] ${
                isActive ? 'text-primary' : 'text-muted-foreground'
              }`
            }
          >
            <item.icon className="h-5 w-5" />
            {t(item.labelKey)}
          </NavLink>
        ))}
      </nav>
      <div className="h-16 md:hidden" />
    </div>
  );
};

export default Layout;
