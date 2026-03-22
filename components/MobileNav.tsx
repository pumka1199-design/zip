'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MessageSquare, Users, UserCircle, Settings, Plus } from 'lucide-react';
import { useAuthStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { useEffect } from 'react';

export function MobileNav() {
  const pathname = usePathname();
  const { user } = useAuthStore();

  useEffect(() => {
    const { user: currentUser } = useAuthStore.getState();
    if (!currentUser) {
      fetch('/api/auth/session')
        .then(r => r.json())
        .then(data => {
          if (data.user) {
            useAuthStore.getState().login(data.user);
          }
        })
        .catch(() => {});
    }
  }, []);

  if (pathname?.startsWith('/chat/')) {
    return null;
  }

  const navItems = [
    { href: '/', label: 'Каталог', icon: Users, auth: false },
    { href: '/my-characters', label: 'Персонажи', icon: UserCircle, auth: true },

    { href: '/my-characters/new', label: 'Создать', icon: Plus, auth: true, special: true },
    { href: '/chats', label: 'Чаты', icon: MessageSquare, auth: true },
    { href: '/settings', label: 'Настройки', icon: Settings, auth: true },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-zinc-950 border-t border-zinc-800 md:hidden">
      <div className="flex justify-between items-end pb-2 pt-2 px-2 relative">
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
    </nav>
  );
}