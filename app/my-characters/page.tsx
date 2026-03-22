'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getCharactersByCreator, deleteCharacter as deleteCharApi, Character, getUserById } from '@/lib/api-db';
import { useAuthStore } from '@/lib/store';
import { Plus, Edit, Trash2, Globe, Lock, Sparkles, Users, MessageSquare, Heart, Info, Star, Zap, Shield, Flame, Crown, User as UserIcon } from 'lucide-react';
import { motion } from 'motion/react';
import Image from 'next/image';

import { getTagStyle } from '@/lib/tags';

export default function MyCharacters() {
  const [characters, setCharacters] = useState<Character[]>([]);
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    getCharactersByCreator(user.id).then(setCharacters).catch(console.error);
  }, [user, router]);

  const handleDelete = async (id: string) => {
    if (!confirm('Удалить персонажа?')) return;
    await deleteCharApi(id);
    setCharacters(prev => prev.filter(c => c.id !== id));
  };

  if (!user) return null;

  return (
    <div className="p-2.5 md:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 md:mb-8 gap-3"
        >
          <div>
            <h1 className="text-xl md:text-4xl font-bold mb-1 md:mb-2">
              <span className="bg-gradient-to-r from-white via-purple-200 to-pink-200 bg-clip-text text-transparent">
                Мои персонажи
              </span>
            </h1>
            <p className="text-zinc-400 text-xs md:text-base flex items-center gap-2">
              <Users className="w-3 h-3 md:w-4 md:h-4" />
              Управляйте созданными вами персонажами
            </p>
          </div>
          <Link 
            href="/my-characters/new" 
            className="flex items-center space-x-2 px-4 py-2 md:px-6 md:py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg md:rounded-xl text-sm md:text-base font-semibold hover:from-purple-400 hover:to-pink-400 transition-all shadow-lg shadow-purple-500/25"
          >
            <Plus className="w-4 h-4 md:w-5 md:h-5" />
            <span>Создать</span>
          </Link>
        </motion.div>

        {characters.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12 md:py-20 rounded-2xl md:rounded-3xl bg-gradient-to-b from-zinc-900/50 to-zinc-900/30 border border-zinc-800/50 backdrop-blur-sm"
          >
            <div className="w-16 h-16 md:w-24 md:h-24 mx-auto mb-4 md:mb-6 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
              <Sparkles className="w-8 h-8 md:w-12 md:h-12 text-zinc-600" />
            </div>
            <p className="text-base md:text-xl text-zinc-400 mb-2">У вас пока нет персонажей</p>
            <p className="text-zinc-500 mb-6">Создайте своего первого AI-персонажа</p>
            <Link href="/my-characters/new" className="inline-flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-semibold hover:from-purple-400 hover:to-pink-400 transition-all shadow-lg shadow-purple-500/25">
              <Plus className="w-5 h-5" />
              <span>Создать персонажа</span>
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2 md:gap-6 items-stretch">
            {characters.map((char, i) => {
              const tags = char.tags ? char.tags.split(',').slice(0, 3) : [];
              const hash = char.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
              const stats = {
                views: (hash * 137) % 1000000 + 50000,
                likes: (hash * 43) % 2000 + 100,
              };
              
              return (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05, duration: 0.4 }}
                  key={char.id}
                  className="group h-full"
                >
                  <div className="relative h-full flex flex-col bg-[#111119] rounded-xl overflow-hidden border border-zinc-800/50 hover:border-zinc-700/70 transition-all duration-300 shadow-lg hover:shadow-xl hover:shadow-purple-500/5">
                    <div className="relative aspect-[4/5] overflow-hidden">
                      {char.avatar ? (
                        <Image src={char.avatar} alt={char.name} fill className="object-cover" referrerPolicy="no-referrer" unoptimized={char.avatar.startsWith('data:')} loading="lazy" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-900/50 to-pink-900/50">
                          <span className="text-6xl font-bold text-white/30">{char.name.charAt(0).toUpperCase()}</span>
                        </div>
                      )}
                      
                      <div className="absolute top-2 right-2 flex items-center gap-1">
                        <div className={`w-6 h-6 rounded-full backdrop-blur-sm flex items-center justify-center border border-white/10 ${char.isPublic ? 'bg-emerald-500/50' : 'bg-zinc-800/80'}`}>
                          {char.isPublic ? <Globe className="w-3 h-3 text-white" /> : <Lock className="w-3 h-3 text-zinc-300" />}
                        </div>
                      </div>
                    </div>
                    
                    <div className="p-2 md:p-3 flex flex-col flex-1">
                      <div className="flex items-start justify-between mb-1">
                        <h3 className="text-sm font-bold text-white truncate flex-1 pr-2">
                          {char.name}
                        </h3>
                        <Link href={`/my-characters/${char.id}/edit`} onClick={(e) => e.stopPropagation()} className="p-1 text-zinc-500 hover:text-zinc-300 transition-colors">
                          <Edit className="w-4 h-4" />
                        </Link>
                      </div>
                      
                      <p className="text-xs md:text-sm font-medium text-purple-300">
                        @{user.username}
                      </p>
                      
                      <p className="text-xs text-zinc-300 line-clamp-2 mb-3 mt-1" style={{ overflowWrap: 'anywhere' }}>
                        {char.description}
                      </p>
                      
                      {tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-1.5 md:mb-3">
                          {tags.map((tag: string, idx: number) => {
                            const style = getTagStyle(tag);
                            const Icon = style.icon;
                            return (
                              <span 
                                key={idx} 
                                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 ${style.bg} rounded text-[9px] font-medium ${style.text}`}
                              >
                                <Icon className="w-2.5 h-2.5" />
                                {tag.trim()}
                              </span>
                            );
                          })}
                        </div>
                      )}
                      
                      <div className="flex items-center justify-center gap-3 text-[9px] md:text-[10px] text-zinc-500 mt-auto pt-1">
                        <div className="flex items-center justify-center gap-1 min-w-[3rem]">
                          <MessageSquare className="w-3 h-3 text-zinc-400" />
                          <span>{stats.views >= 1000 ? `${(stats.views / 1000).toFixed(1)}k` : stats.views}</span>
                        </div>
                        <div className="flex items-center justify-center gap-1 min-w-[3rem]">
                          <Heart className="w-3 h-3 text-pink-400" />
                          <span>{stats.likes}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-1 mt-2">
                        <Link href={`/character/${char.id}`} className="flex-1 flex items-center justify-center gap-1 py-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-400 hover:to-pink-400 text-white rounded-lg text-xs font-medium transition-all shadow-lg">
                          <MessageSquare className="w-3.5 h-3.5" />
                          Чат
                        </Link>
                        <button onClick={() => handleDelete(char.id)} className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-all border border-red-500/30">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
