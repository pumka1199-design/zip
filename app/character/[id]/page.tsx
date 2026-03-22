'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getDB, Character, Chat, Message, User, deleteCharacter as deleteCharApi, getUserById } from '@/lib/api-db';
import { useAuthStore } from '@/lib/store';
import { formatCharacterText } from '@/lib/utils';
import { v4 as uuidv4 } from 'uuid';
import { ArrowLeft, MessageSquare, Lock, User as UserIcon, BookOpen, Sparkles, Loader2, Edit2, Trash2, Heart, Eye, Clock, AtSign, Info, MoreVertical, MessageCircle, Users, Crown, Star, Zap, Flame, Shield } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'motion/react';
import { getTagStyle, parseTags, formatTag } from '@/lib/tags';

function LikeButton({ characterId, initialLikes }: { characterId: string; initialLikes: number }) {
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(initialLikes);
  
  const handleLike = () => {
    if (liked) {
      setLikesCount(prev => prev - 1);
    } else {
      setLikesCount(prev => prev + 1);
    }
    setLiked(!liked);
  };
  
  return (
    <button
      onClick={handleLike}
      className={`w-full mt-3 flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-base transition-all shadow-lg ${
        liked
          ? 'bg-gradient-to-r from-pink-500 to-red-500 text-white hover:from-pink-400 hover:to-red-400 shadow-pink-500/20'
          : 'bg-gradient-to-r from-zinc-700 to-zinc-600 text-white hover:from-zinc-600 hover:to-zinc-500 shadow-zinc-500/20'
      }`}
    >
      <Heart className={`w-5 h-5 ${liked ? 'fill-current' : ''}`} />
      <span>{liked ? 'Лайк поставлен!' : 'Поставить лайк'}</span>
      <span className="ml-1 bg-white/20 px-2 py-0.5 rounded-full text-sm">
        {likesCount}
      </span>
    </button>
  );
}

export default function CharacterProfilePage() {
  const { id } = useParams();
  const [mounted, setMounted] = useState(false);
  const [character, setCharacter] = useState<Character | null>(null);
  const [creator, setCreator] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isStartingChat, setIsStartingChat] = useState(false);
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchCharacter = async () => {
      if (!id || typeof id !== 'string') return;
      const db = await getDB();
      if (!db || !isMounted) return;

      const char = await db.get('characters', id);
      if (!char) {
        router.push('/');
        return;
      }
      if (isMounted) {
        setCharacter(char);
        
        if (char.creatorId) {
          const creatorData = await getUserById(char.creatorId);
          if (isMounted) {
            setCreator(creatorData);
          }
        }
        
        setIsLoading(false);
      }
    };
    
    fetchCharacter();
    return () => { isMounted = false; };
  }, [id, router]);

  const handleStartChat = async () => {
    if (!user || !character) {
      router.push('/login');
      return;
    }

    setIsStartingChat(true);
    const db = await getDB();
    if (!db) return;

    const newChat: Chat = {
      id: uuidv4(),
      characterId: character.id,
      userId: user.id,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const firstMsg: Message = {
      id: uuidv4(),
      chatId: newChat.id,
      role: 'model',
      content: character.firstMessage,
      createdAt: Date.now(),
    };

    newChat.currentMessageId = firstMsg.id;

    const tx = db.transaction(['chats', 'messages'], 'readwrite');
    await tx.objectStore('chats').add(newChat);
    await tx.objectStore('messages').add(firstMsg);
    await tx.done;

    router.push(`/chat/${newChat.id}`);
  };

  const handleDelete = async () => {
    if (!confirm('Удалить персонажа?')) return;
    await deleteCharApi(character!.id);
    router.push('/my-characters');
  };

  if (isLoading || !character) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-purple-500 mx-auto mb-4" />
          <p className="text-zinc-400">Загрузка персонажа...</p>
        </div>
      </div>
    );
  }

  const isOwner = user?.id === character.creatorId;
  const showPersonality = isOwner || character.hidePersonality !== 1;
  const showScenario = isOwner || character.hideScenario !== 1;

  return (
    <div className="min-h-screen overflow-x-hidden">
      <div className="max-w-6xl mx-auto px-2.5 md:px-6 py-3 md:py-10">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-3 md:mb-6"
        >
            <Link href="/" className="inline-flex items-center gap-1 px-2 py-1 md:px-4 md:py-2 rounded-md md:rounded-xl bg-zinc-800/50 text-zinc-400 hover:text-white hover:bg-zinc-700/50 transition-all border border-zinc-700/30 text-xs md:text-sm">
            <ArrowLeft className="w-3 h-3 md:w-4 md:h-4" />
            Назад
          </Link>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-2 flex justify-center"
          >
            <div className="w-full max-w-[320px]">
              <div className="bg-[#111119] rounded-xl border border-zinc-800/50 shadow-xl">
                <div className="relative">
                  {character.avatar ? (
                    <img 
                      src={character.avatar} 
                      alt={character.name} 
                      className="w-full object-contain bg-zinc-900/50"
                    />
                  ) : (
                    <div className="w-full aspect-[4/5] flex items-center justify-center bg-gradient-to-br from-purple-900/50 to-pink-900/50">
                      <span className="text-6xl font-bold text-white/30">{character.name.charAt(0).toUpperCase()}</span>
                    </div>
                  )}
                  <div className="absolute top-2 right-2">
                    <div className="w-6 h-6 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center border border-white/10">
                      <Info className="w-3.5 h-3.5 text-zinc-300" />
                    </div>
                  </div>
                </div>
                
                <div className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="text-base font-bold text-white truncate flex-1 pr-2">
                      {character.name}
                    </h3>
                    <MoreVertical className="w-5 h-5 text-zinc-500" />
                  </div>
                  
{creator && (
                    <p className="text-sm text-purple-400 mb-2">
                      @{creator.username}
                    </p>
                  )}


                  {character.tags && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {parseTags(character.tags).slice(0, 3).map((tag: string, idx: number) => {
                        const style = getTagStyle(tag);
                        const Icon = style.icon;
                        return (
                          <span 
                            key={idx} 
                            className={`inline-flex items-center gap-1 px-2 py-1 ${style.bg} rounded-lg text-xs font-medium ${style.text}`}
                          >
                            <Icon className="w-3 h-3" />
                            {formatTag(tag)}
                          </span>
                        );
                      })}
                    </div>
                  )}
                  
                  <div className="flex items-center gap-4 text-sm text-white font-bold mt-3">
                    <div className="flex items-center gap-1.5">
                      <MessageCircle className="w-5 h-5 text-blue-400" />
                      <span>{mounted ? Math.floor(Math.random() * 1000) + 50 : '---'}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Heart className="w-5 h-5 text-pink-400" />
                      <span>{mounted ? Math.floor(Math.random() * 5000) + 100 : '---'}</span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={handleStartChat}
                disabled={isStartingChat}
                className="w-full mt-4 flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 rounded-xl font-semibold text-base hover:from-purple-500 hover:to-pink-500 transition-all shadow-lg shadow-purple-500/20"
              >
                {isStartingChat ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <MessageSquare className="w-5 h-5" />
                    <span>Начать чат</span>
                  </>
                )}
              </button>
              
              <LikeButton characterId={character.id} initialLikes={mounted ? Math.floor(Math.random() * 5000) + 100 : 0} />
              
              {isOwner && (
                <div className="flex gap-3 mt-2">
                  <Link href={`/my-characters/${character.id}/edit`} className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-zinc-800/60 text-white rounded-xl text-sm font-medium hover:bg-zinc-700/60 transition-all border border-zinc-700/40">
                    <Edit2 className="w-4 h-4" />
                    Изменить
                  </Link>
                  <button onClick={handleDelete} className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-red-500/10 text-red-400 rounded-xl text-sm font-medium hover:bg-red-500/20 transition-all border border-red-500/20">
                    <Trash2 className="w-4 h-4" />
                    Удалить
                  </button>
                </div>
              )}
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-3 space-y-4"
          >
            {character.description && (
              <div className="p-5 rounded-xl bg-violet-950/40 border border-violet-500/30">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Info className="w-5 h-5 text-violet-300" />
                    <h2 className="font-bold text-violet-200 text-sm">Описание</h2>
                  </div>
                  <span className="text-xs font-mono px-2 py-1 rounded-full bg-violet-500/20 text-violet-300">
                    {character.description.length} симв.
                  </span>
                </div>
                <p className="text-zinc-300 text-sm leading-relaxed bg-violet-900/30 p-3 rounded-lg break-words">
                  {character.description}
                </p>
              </div>
            )}

            <div className="p-5 rounded-xl bg-emerald-950/40 border border-emerald-500/30">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <UserIcon className="w-5 h-5 text-emerald-300" />
                  <h2 className="font-bold text-emerald-200 text-sm">Личность</h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-300">
                    {showPersonality ? (character.personality?.length || 0) : '—'} симв.
                  </span>
                  {isOwner && (
                    <span className="flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-300">
                      <Eye className="w-3 h-3" />
                      {character.hidePersonality === 1 ? 'Скрыто' : 'Видно всем'}
                    </span>
                  )}
                </div>
              </div>
              {showPersonality ? (
                <div 
                  className="text-zinc-300 text-sm leading-relaxed bg-emerald-900/30 p-3 rounded-lg break-words"
                  dangerouslySetInnerHTML={{ __html: formatCharacterText(character.personality || 'Не определено.') }}
                />
              ) : (
                <div className="flex items-center gap-2 text-zinc-400 bg-emerald-900/20 p-3 rounded-lg text-sm">
                  <Lock className="w-4 h-4" />
                  <span>Скрыто создателем.</span>
                </div>
              )}
            </div>

            <div className="p-5 rounded-xl bg-blue-950/40 border border-blue-500/30">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-blue-300" />
                  <h2 className="font-bold text-blue-200 text-sm">Сценарий</h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono px-2 py-1 rounded-full bg-blue-500/20 text-blue-300">
                    {showScenario ? (character.scenario?.length || 0) : '—'} симв.
                  </span>
                  {isOwner && (
                    <span className="flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full bg-blue-500/20 text-blue-300">
                      <Eye className="w-3 h-3" />
                      {character.hideScenario === 1 ? 'Скрыто' : 'Видно всем'}
                    </span>
                  )}
                </div>
              </div>
              {showScenario ? (
                <div 
                  className="text-zinc-300 text-sm leading-relaxed bg-blue-900/30 p-3 rounded-lg break-words"
                  dangerouslySetInnerHTML={{ __html: formatCharacterText(character.scenario || 'Не определено.') }}
                />
              ) : (
                <div className="flex items-center gap-2 text-zinc-400 bg-blue-900/20 p-3 rounded-lg text-sm">
                  <Lock className="w-4 h-4" />
                  <span>Скрыто создателем.</span>
                </div>
              )}
            </div>

            <div className="p-5 rounded-xl bg-amber-950/40 border border-amber-500/30">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-300" />
                  <h2 className="font-bold text-amber-200 text-sm">Первое сообщение</h2>
                </div>
                <span className="text-xs font-mono px-2 py-1 rounded-full bg-amber-500/20 text-amber-300">
                  {character.firstMessage?.length || 0} симв.
                </span>
              </div>
              <div className="bg-amber-900/30 p-3 rounded-lg">
                <div 
                  className="text-zinc-300 text-sm leading-relaxed break-words"
                  dangerouslySetInnerHTML={{ __html: formatCharacterText(character.firstMessage) }}
                />
              </div>
            </div>
            
            {/* Комментарии */}
            <div className="p-5 rounded-xl bg-zinc-900/60 border border-zinc-700/50">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-5 h-5 text-zinc-300" />
                  <h2 className="font-bold text-zinc-200 text-sm">Комментарии</h2>
                </div>
                <span className="text-xs font-mono px-2 py-1 rounded-full bg-zinc-700/50 text-zinc-300">
                  3
                </span>
              </div>
              
              {/* Форма добавления */}
              <div className="mb-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Написать комментарий..."
                    className="flex-1 bg-zinc-800/80 border border-zinc-700/50 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-purple-500/50"
                  />
                  <button className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-500 transition-colors">
                    Отправить
                  </button>
                </div>
              </div>
              
              {/* Список комментариев */}
              <div className="space-y-3">
                <div className="p-3 bg-zinc-800/40 rounded-lg border border-zinc-700/30">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-xs font-bold text-white">
                      U
                    </div>
                    <span className="text-sm font-medium text-purple-300">@user123</span>
                    <span className="text-xs text-zinc-500">2 дня назад</span>
                  </div>
                  <p className="text-sm text-zinc-300">Отличный персонаж! Очень интересная личность и хорошо прописанный сценарий.</p>
                </div>
                
                <div className="p-3 bg-zinc-800/40 rounded-lg border border-zinc-700/30">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-xs font-bold text-white">
                      A
                    </div>
                    <span className="text-sm font-medium text-blue-300">@anime_fan</span>
                    <span className="text-xs text-zinc-500">5 дней назад</span>
                  </div>
                  <p className="text-sm text-zinc-300">Попробовал в чате, очень живой и интересный. Рекомендую!</p>
                </div>
                
                <div className="p-3 bg-zinc-800/40 rounded-lg border border-zinc-700/30">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center text-xs font-bold text-white">
                      M
                    </div>
                    <span className="text-sm font-medium text-green-300">@master</span>
                    <span className="text-xs text-zinc-500">1 неделю назад</span>
                  </div>
                  <p className="text-sm text-zinc-300">Хорошая работа! Первое сообщение очень цепляющее.</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
