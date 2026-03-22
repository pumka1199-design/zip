'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MessageSquare, Users, UserCircle, Settings, LogIn, LogOut } from 'lucide-react';
import { useAuthStore, useSettingsStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { useEffect } from 'react';

export function Sidebar() {
  const pathname = usePathname();
  const { user, login, logout } = useAuthStore();
  const { selectedApiKeyId } = useSettingsStore();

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

  // Sidebar is hidden on chat pages for mobile, but shown on desktop
  // if (pathname?.startsWith('/chat/')) {
  //   return null;
  // }

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    logout();
  };

  const navItems = [
    { href: '/', label: 'Каталог', icon: Users, auth: false },
    { href: '/my-characters', label: 'Мои персонажи', icon: UserCircle, auth: true },

    { href: '/chats', label: 'Чаты', icon: MessageSquare, auth: true },
    { href: '/settings', label: 'Настройки', icon: Settings, auth: true },
  ];

  return (
    <nav className="hidden md:flex w-64 flex-col bg-gradient-to-b from-zinc-900/95 via-zinc-900/98 to-zinc-950/100 border-r border-zinc-800/50 backdrop-blur-xl">
      <div className="p-6 border-b border-zinc-800/50">
        <Link href="/" className="flex items-center space-x-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 via-pink-500 to-violet-600 flex items-center justify-center shadow-lg shadow-purple-500/25 transition-all duration-200 group-hover:shadow-purple-500/40">
            <span className="text-white font-bold text-xl">S</span>
          </div>
          <div>
            <span className="text-xl font-bold bg-gradient-to-r from-white via-purple-200 to-pink-200 bg-clip-text text-transparent">Sarial AI</span>
            <p className="text-[10px] text-zinc-500 -mt-1">Your AI Companion</p>
          </div>
        </Link>
      </div>

      <div className="flex-1 px-3 py-4">
        <div className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const targetHref = item.auth && !user ? '/login' : item.href;
            const isActive = pathname === item.href;
            
            return (
              <Link
                key={item.href}
                href={targetHref}
                className={cn(
                  'flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150',
                  isActive
                    ? 'bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-white border border-purple-500/30'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50 border border-transparent'
                )}
              >
                <div className={cn(
                  'p-2 rounded-lg transition-colors duration-150',
                  isActive ? 'bg-gradient-to-br from-purple-500 to-pink-500' : ''
                )}>
                  <Icon className={cn('w-4 h-4', isActive ? 'text-white' : '')} />
                </div>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="p-4 border-t border-zinc-800/50">
        {user ? (
          <div className="space-y-3">
            <div className="flex items-center space-x-3 p-3 rounded-xl bg-gradient-to-r from-zinc-800/50 to-zinc-800/30 border border-zinc-700/30">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <span className="text-white font-bold">{user.username?.charAt(0).toUpperCase()}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">@{user.username}</p>
                <div className="flex items-center space-x-1">
                  {selectedApiKeyId ? (
                    <>
                      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                      <span className="text-[10px] text-emerald-400">Online</span>
                    </>
                  ) : (
                    <>
                      <div className="w-2 h-2 rounded-full bg-red-500"></div>
                      <span className="text-[10px] text-red-400">Нет ключа API</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center justify-center space-x-2 w-full py-2.5 text-sm text-zinc-400 hover:text-white bg-zinc-800/30 hover:bg-zinc-700/50 rounded-xl border border-zinc-700/30 hover:border-zinc-600/50 transition-colors duration-150"
            >
              <LogOut className="w-4 h-4" />
              <span>Выйти</span>
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            className="flex items-center justify-center space-x-2 py-3 text-sm font-semibold bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-400 hover:to-pink-400 text-white rounded-xl shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 transition-all duration-150"
          >
            <LogIn className="w-4 h-4" />
            <span>Войти</span>
          </Link>
        )}
      </div>
    </nav>
  );
}
