'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MessageSquare, Users, UserCircle, Settings, LogIn, LogOut, Plus } from 'lucide-react';
import { useAuthStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { useEffect } from 'react';

export function Nav() {
  const pathname = usePathname();
  const { user, login, logout } = useAuthStore();

  useEffect(() => {
    const { user: currentUser } = useAuthStore.getState();
    if (!currentUser) {
      fetch('/api/auth/session')
        .then(r => r.json())
        .then(data => {
          if (data.user) {
            login(data.user);
          }
        })
        .catch(() => {});
    }
  }, [login]);

  if (pathname?.startsWith('/chat/')) {
    return null;
  }

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    logout();
  };

  const navItems = [
    { href: '/', label: 'Каталог', icon: Users, auth: false },
    { href: '/my-characters', label: 'Мои персы', icon: UserCircle, auth: true },
    { href: '/my-characters/new', label: 'Создать', icon: Plus, auth: true, special: true },
    { href: '/chats', label: 'Мои чаты', icon: MessageSquare, auth: true },
    { href: '/settings', label: 'Настройки', icon: Settings, auth: true },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-zinc-950 border-t border-zinc-800 md:top-0 md:bottom-auto md:border-t-0 md:border-b">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Desktop Nav */}
          <div className="hidden md:flex items-center space-x-8">
            <Link href="/" className="text-xl font-bold text-white tracking-tighter">
              CharAI
            </Link>
            <div className="flex space-x-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const targetHref = item.auth && !user ? '/login' : item.href;
                const isActive = pathname === item.href;
                
                if (item.special) {
                  return (
                    <Link
                      key={item.href}
                      href={targetHref}
                      className="flex items-center space-x-2 px-4 py-2 ml-2 rounded-full text-sm font-medium bg-white text-zinc-950 hover:bg-zinc-200 transition-colors"
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                }

                return (
                  <Link
                    key={item.href}
                    href={targetHref}
                    className={cn(
                      'flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-zinc-800 text-white'
                        : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Mobile Nav */}
          <div className="flex md:hidden w-full justify-between items-end pb-2 pt-2 px-2 relative">
            {navItems.map((item) => {
              const Icon = item.icon;
              const targetHref = item.auth && !user ? '/login' : item.href;
              const isActive = pathname === item.href;
              
              if (item.special) {
                return (
                  <Link
                    key={item.href}
                    href={targetHref}
                    className="flex flex-col items-center justify-center -mt-6 relative z-10"
                  >
                    <div className="w-12 h-12 bg-white text-zinc-950 rounded-full flex items-center justify-center shadow-lg shadow-white/10 mb-1">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] font-medium text-zinc-400">{item.label}</span>
                  </Link>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={targetHref}
                  className={cn(
                    'flex flex-col items-center justify-center w-16 transition-colors',
                    isActive ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
                  )}
                >
                  <Icon className="w-6 h-6 mb-1" />
                  <span className="text-[10px] font-medium">{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Desktop Auth */}
          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <div className="flex items-center space-x-4">
                <span className="text-sm text-zinc-400">@{user.username}</span>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-2 text-sm text-zinc-400 hover:text-white transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Выйти</span>
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="flex items-center space-x-2 text-sm text-zinc-400 hover:text-white transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>Войти</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
