'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { batch, getChatsByUser, getCharacter, getMessagesByChat, Chat, Character, Message } from '@/lib/api-db';
import { useAuthStore } from '@/lib/store';
import Image from 'next/image';
import { ChevronDown, ChevronRight, MessageSquare, Trash2, Plus, Clock, Sparkles, MoreVertical } from 'lucide-react';

const stripHtml = (html: string) => html.replace(/<[^>]*>/g, '');
import { motion, AnimatePresence } from 'motion/react';

interface ChatWithDetails extends Chat {
  lastMessage?: Message;
}

interface CharacterGroup {
  character: Character;
  chats: ChatWithDetails[];
}

export default function MyChatsPage() {
  const [groups, setGroups] = useState<CharacterGroup[]>([]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!user) { router.push('/login'); return; }

    async function load() {
      const userChats = await getChatsByUser(user!.id);
      if (userChats.length === 0) return;

      const ops = (userChats as Chat[]).flatMap((chat: Chat) => [
        { store: 'characters', action: 'get', data: { id: chat.characterId } },
        { store: 'messages', action: 'getByChat', data: { chatId: chat.id } },
      ]);
      const results = await batch(ops);

      const charMap = new Map<string, Character>();
      const msgMap = new Map<string, Message[]>();
      for (let i = 0; i < userChats.length; i++) {
        const char = results[i * 2] as Character | null;
        const msgs = (results[i * 2 + 1] || []) as Message[];
        if (char) charMap.set(char.id, char);
        msgMap.set((userChats[i] as Chat).id, msgs);
      }

      const groupsMap: Record<string, CharacterGroup> = {};
      for (const chat of userChats) {
        const character = charMap.get(chat.characterId);
        if (!character) continue;
        const msgs = msgMap.get(chat.id) || [];
        const lastMsg = msgs.length > 0 ? msgs.reduce((a, b) => b.createdAt > a.createdAt ? b : a) : undefined;
        if (!groupsMap[chat.characterId]) groupsMap[chat.characterId] = { character, chats: [] };
        groupsMap[chat.characterId].chats.push({ ...chat, lastMessage: lastMsg });
      }

      const sorted = Object.values(groupsMap)
        .map(g => ({ ...g, chats: g.chats.sort((a, b) => b.updatedAt - a.updatedAt) }))
        .sort((a, b) => (b.chats[0]?.updatedAt || 0) - (a.chats[0]?.updatedAt || 0));

      setGroups(sorted);
      if (sorted.length > 0) setExpanded({ [sorted[0].character.id]: true });
    }

    load();
  }, [user, router]);

  const toggleGroup = (id: string) => setExpanded(prev => ({ ...prev, [id]: !prev[id] }));

  const handleDelete = async (e: React.MouseEvent, chatId: string, charId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm('Удалить этот чат?')) return;
    await batch([
      { store: 'chats', action: 'delete', data: { id: chatId } },
    ]);
    setGroups(prev => prev.map(g =>
      g.character.id === charId
        ? { ...g, chats: g.chats.filter(c => c.id !== chatId) }
        : g
    ).filter(g => g.chats.length > 0));
  };

  if (!user) return null;

  return (
    <div className="p-2.5 md:p-6 lg:p-8 overflow-x-hidden">
      <div className="max-w-4xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 md:mb-8"
        >
          <h1 className="text-xl md:text-4xl font-bold mb-1 md:mb-2">
            <span className="bg-gradient-to-r from-white via-purple-200 to-pink-200 bg-clip-text text-transparent">
              Мои чаты
            </span>
          </h1>
          <p className="text-zinc-400 text-xs md:text-base flex items-center gap-2">
            <MessageSquare className="w-3 h-3 md:w-4 md:h-4" />
            Продолжите ваши беседы
          </p>
        </motion.div>

        {groups.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12 md:py-20 rounded-2xl md:rounded-3xl bg-gradient-to-b from-zinc-900/50 to-zinc-900/30 border border-zinc-800/50 backdrop-blur-sm"
          >
            <div className="w-16 h-16 md:w-24 md:h-24 mx-auto mb-4 md:mb-6 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
              <MessageSquare className="w-8 h-8 md:w-12 md:h-12 text-zinc-600" />
            </div>
            <p className="text-base md:text-xl text-zinc-400 mb-2">У вас пока нет чатов</p>
            <p className="text-zinc-500 mb-6">Начните общение с персонажем</p>
            <Link href="/" className="inline-flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-semibold hover:from-purple-400 hover:to-pink-400 transition-all shadow-lg shadow-purple-500/25">
              <Sparkles className="w-5 h-5" />
              <span>Выбрать персонажа</span>
            </Link>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {groups.map((group) => (
              <motion.div 
                key={group.character.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl bg-gradient-to-br from-zinc-800/50 to-zinc-900/50 border border-zinc-700/30 backdrop-blur-sm overflow-hidden"
              >
                <button
                  onClick={() => toggleGroup(group.character.id)}
                  className="w-full flex items-center justify-between p-3 md:p-5 hover:bg-zinc-800/30 transition-colors"
                >
                  <div className="flex items-center space-x-3 md:space-x-4">
                    <div className="relative w-10 h-10 md:w-14 md:h-14 rounded-lg md:rounded-xl overflow-hidden border-2 border-purple-500/30 shadow-lg shadow-purple-500/10">
                      {group.character.avatar ? (
                        <Image src={group.character.avatar} alt={group.character.name} fill className="object-cover" referrerPolicy="no-referrer" unoptimized={group.character.avatar.startsWith('data:')} loading="lazy" />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                          <span className="text-white font-bold text-xl">{group.character.name.charAt(0)}</span>
                        </div>
                      )}
                    </div>
                    <div className="text-left">
                      <h2 className="font-bold text-white text-sm md:text-lg">{group.character.name}</h2>
                      <div className="flex items-center space-x-2 text-sm text-zinc-500">
                        <MessageSquare className="w-4 h-4" />
                        <span>{group.chats.length} чатов</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Link
                      href={`/character/${group.character.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white text-sm font-medium hover:from-purple-400 hover:to-pink-400 transition-all shadow-lg shadow-purple-500/20"
                    >
                      <Plus className="w-4 h-4" />
                      <span className="hidden sm:inline">Новый</span>
                    </Link>
                    <ChevronDown className={`w-5 h-5 text-zinc-500 transition-transform duration-300 ${expanded[group.character.id] ? 'rotate-180' : ''}`} />
                  </div>
                </button>

                <AnimatePresence>
                  {expanded[group.character.id] && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-5 space-y-2">
                        {group.chats.map((chat, i) => (
                          <motion.div
                            key={chat.id}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.05 }}
                          >
                            <Link href={`/chat/${chat.id}`} className="block group">
                              <div className="flex items-center justify-between p-3 md:p-4 rounded-xl bg-zinc-900/50 hover:bg-zinc-800/50 border border-zinc-700/30 hover:border-zinc-600/50 transition-all">
                                <div className="overflow-hidden flex-1 min-w-0">
                                  <div className="flex items-center space-x-2 mb-1">
                                    <Clock className="w-3 h-3 text-zinc-500" />
                                    <span className="text-xs text-zinc-500">
                                      {new Date(chat.updatedAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  </div>
                                  <div className="text-sm text-zinc-300 group-hover:text-white transition-colors line-clamp-2">
                                    {chat.lastMessage ? (
                                      <span>{stripHtml(chat.lastMessage.content).slice(0, 80)}</span>
                                    ) : (
                                      <span>Начните общение...</span>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 ml-4">
                                  <button
                                    onClick={(e) => handleDelete(e, chat.id, group.character.id)}
                                    className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                  <ChevronRight className="w-4 h-4 text-zinc-500" />
                                </div>
                              </div>
                            </Link>
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
