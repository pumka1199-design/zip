'use client';

import { useState, useEffect, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getDB } from '@/lib/api-db';
import { useAuthStore } from '@/lib/store';
import { v4 as uuidv4 } from 'uuid';
import { LogIn, UserPlus, Chrome, Sparkles, MessageSquare } from 'lucide-react';
import { motion } from 'motion/react';

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  return match ? decodeURIComponent(match[2]) : null;
}

function LoginContent() {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isGoogleCallback, setIsGoogleCallback] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, user } = useAuthStore();

  const authError = useMemo(() => {
    const e = searchParams.get('error');
    if (e === 'no_code') return 'Google авторизация отменена.';
    if (e === 'token_failed') return 'Ошибка получения токена Google.';
    if (e === 'auth_failed') return 'Ошибка авторизации Google.';
    return '';
  }, [searchParams]);

  useEffect(() => {
    if (user) {
      router.push('/');
      return;
    }

    const isGoogle = searchParams.get('google') === '1';
    setIsGoogleCallback(isGoogle);
    
    if (!isGoogle) return;

    const googleAuth = getCookie('google_auth');
    if (!googleAuth) return;

    let userData: { id: string; email: string; name: string; image: string };
    let parseError = false;
    try {
      userData = JSON.parse(googleAuth);
    } catch {
      parseError = true;
    }
    if (parseError) {
      setError('Ошибка обработки данных Google.');
      return;
    }
    document.cookie = 'google_auth=; Max-Age=0; path=/';

    fetch('/api/auth/google/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData!),
    })
      .then(r => r.json())
      .then(data => {
        if (data.user) {
          login(data.user);
          router.push('/');
        }
      })
      .catch(() => setError('Ошибка сохранения пользователя.'));
  }, [user, login, router, searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username || !password) {
      setError('Заполните все поля.');
      return;
    }

    const db = await getDB();
    if (!db) return;

    try {
      if (isLogin) {
        const user = await db.transaction('users', 'readonly').store.index('by-username').get(username);
        if (user && user.passwordHash === password) {
          login({ id: user.id, username: user.username });
          router.push('/');
        } else {
          setError('Неверное имя пользователя или пароль.');
        }
      } else {
        const existingUser = await db.transaction('users', 'readonly').store.index('by-username').get(username);
        if (existingUser) {
          setError('Пользователь уже существует.');
          return;
        }

        const newUser = {
          id: uuidv4(),
          username,
          email: null as any,
          image: null as any,
          passwordHash: password,
          createdAt: Date.now(),
        };

        const tx = db.transaction('users', 'readwrite');
        await tx.store.add(newUser);
        await tx.done;

        login({ id: newUser.id, username: newUser.username });
        router.push('/');
      }
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Произошла ошибка. Попробуйте снова.');
    }
  };

  const handleGoogleSignIn = () => {
    window.location.href = '/api/auth/google';
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-4 md:mb-8">
          <div className="w-14 h-14 md:w-20 md:h-20 mx-auto mb-3 md:mb-4 rounded-xl md:rounded-2xl bg-gradient-to-br from-purple-500 via-pink-500 to-violet-600 flex items-center justify-center shadow-2xl shadow-purple-500/30">
            <MessageSquare className="w-7 h-7 md:w-10 md:h-10 text-white" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold mb-2">
            <span className="bg-gradient-to-r from-white via-purple-200 to-pink-200 bg-clip-text text-transparent">
              {isLogin ? 'Добро пожаловать' : 'Создать аккаунт'}
            </span>
          </h1>
          <p className="text-zinc-400">
            {isLogin ? 'Войдите, чтобы продолжить' : 'Начните общение с AI-персонажами'}
          </p>
        </div>

        <div className="bg-gradient-to-b from-zinc-800/50 to-zinc-900/50 border border-zinc-700/30 rounded-2xl md:rounded-3xl p-4 md:p-8 backdrop-blur-sm shadow-2xl">
          {(error || authError) && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm p-4 rounded-xl mb-6 backdrop-blur-sm"
            >
              {authError || error}
            </motion.div>
          )}

          <button
            onClick={handleGoogleSignIn}
            className="w-full bg-white text-zinc-900 font-semibold rounded-xl px-4 py-3 md:py-4 flex items-center justify-center space-x-3 hover:bg-zinc-100 transition-all shadow-lg mb-4 md:mb-6"
          >
            <Chrome className="w-5 h-5 md:w-6 md:h-6" />
            <span>Войти через Google</span>
          </button>

          <div className="flex items-center gap-4 mb-4 md:mb-6">
            <div className="flex-1 h-px bg-zinc-700/50" />
            <span className="text-xs text-zinc-500 uppercase tracking-wider">или</span>
            <div className="flex-1 h-px bg-zinc-700/50" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-2">Имя пользователя</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-zinc-900/50 border border-zinc-700/50 rounded-xl px-3 py-2.5 md:px-4 md:py-3.5 text-sm md:text-base text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all"
                placeholder="Введите имя пользователя"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-2">Пароль</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-zinc-900/50 border border-zinc-700/50 rounded-xl px-3 py-2.5 md:px-4 md:py-3.5 text-sm md:text-base text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all"
                placeholder="Введите пароль"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-xl px-4 py-3 md:py-4 flex items-center justify-center space-x-2 hover:from-purple-400 hover:to-pink-400 transition-all shadow-lg shadow-purple-500/25 mt-4 md:mt-6"
            >
              {isLogin ? (
                <>
                  <LogIn className="w-5 h-5" />
                  <span>Войти</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-5 h-5" />
                  <span>Создать аккаунт</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm text-zinc-400 hover:text-white transition-colors"
            >
              {isLogin ? 'Нет аккаунта? ' : 'Уже есть аккаунт? '}
              <span className="text-purple-400 hover:text-purple-300 font-medium">
                {isLogin ? 'Зарегистрироваться' : 'Войти'}
              </span>
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-zinc-600 mt-6">
          Продолжая, вы соглашаетесь с нашими условиями использования
        </p>
      </motion.div>
    </div>
  );
}

export default function Login() {
  return (
    <Suspense fallback={
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}
