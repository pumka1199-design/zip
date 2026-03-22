'use client';

import Image from 'next/image';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { batch, createChatWithMessage, putChat, putMessage, addMessage, getMessagesByChat, deleteMessage as deleteMsgApi, Character, Chat, Message, ApiKey, Profile, getProfilesByUser } from '@/lib/api-db';
import { useAuthStore, useSettingsStore } from '@/lib/store';
import { buildSystemPrompt } from '@/lib/prompts';
import { v4 as uuidv4 } from 'uuid';
import { Send, Settings as SettingsIcon, Loader2, AlertCircle, Trash2, Edit2, RotateCcw, Play, Check, X, ChevronLeft, ChevronRight, ChevronDown, PlusCircle, MoreVertical, MessageSquare, Sparkles, User, Zap, Key, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { GoogleGenAI } from '@google/genai';
import { motion, AnimatePresence } from 'motion/react';
import AccessSetupCard from '@/components/AccessSetupCard';

export default function ChatPage() {
  const { id } = useParams();
  const [mounted, setMounted] = useState(false);
  const [character, setCharacter] = useState<Character | null>(null);
  const [chat, setChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [siblingsMap, setSiblingsMap] = useState<Record<string, Message[]>>({});
  const loadingRef = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { user } = useAuthStore();
  const { selectedModel, selectedApiKeyId, setModel, setApiKeyId } = useSettingsStore();
  const router = useRouter();

  useEffect(() => { setMounted(true); }, []);

  const models = [
    { id: 'gemini-3.1-flash-lite-preview', name: 'Gemini 3.1 Flash Lite' },
    { id: 'gemini-3-flash-preview', name: 'Gemini 3 Flash' },
    { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash' },
  ];

  const loadData = useCallback(async () => {
    if (!id || typeof id !== 'string' || !user || loadingRef.current) return;
    loadingRef.current = true;

    try {
      const results = await batch([
        { store: 'chats', action: 'get', data: { id } },
        { store: 'characters', action: 'get', data: { id } },
        { store: 'chats', action: 'getByUser', data: { userId: user.id } },
        { store: 'apiKeys', action: 'getByUser', data: { userId: user.id } },
      ]);

      const chatById = results[0] as Chat | null;
      const charById = results[1] as Character | null;
      const userChats = results[2] as Chat[];
      const keys = results[3] as ApiKey[];

      setApiKeys(keys);
      if (keys.length > 0 && !selectedApiKeyId) setApiKeyId(keys[0].id);

      const userProfiles = await getProfilesByUser(user.id);
      setProfiles(userProfiles);
      const defaultProfile = userProfiles.find((p: Profile) => p.isDefault);
      if (defaultProfile) setSelectedProfileId(defaultProfile.id);
      else if (userProfiles.length > 0) setSelectedProfileId(userProfiles[0].id);

      let currentChat: Chat | undefined;
      let char: Character | undefined;

      if (chatById) {
        currentChat = chatById;
        const charResult = await batch([{ store: 'characters', action: 'get', data: { id: chatById.characterId } }]);
        char = (charResult[0] as Character) ?? undefined;
      } else if (charById) {
        char = charById;
        currentChat = userChats
          .filter(c => c.characterId === id)
          .sort((a, b) => b.updatedAt - a.createdAt)[0];
      }

      if (!char) { setError('Character not found.'); return; }
      setCharacter(char);

      if (!currentChat) {
        currentChat = {
          id: uuidv4(),
          characterId: char.id,
          userId: user.id,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        const firstMsg: Message = {
          id: uuidv4(),
          chatId: currentChat.id,
          role: 'model',
          content: char.firstMessage || 'Привет!',
          createdAt: Date.now(),
        };
        currentChat.currentMessageId = firstMsg.id;
        await createChatWithMessage(currentChat, firstMsg);
        setChat(currentChat);
        setMessages([firstMsg]);
      } else {
        setChat(currentChat);
        const allMessages = (await getMessagesByChat(currentChat.id)) as Message[];
        const msgMap = new Map(allMessages.map((m: Message) => [m.id, m]));

        let currentId = currentChat.currentMessageId;
        if (!currentId && allMessages.length > 0) {
          currentId = allMessages.sort((a: Message, b: Message) => b.createdAt - a.createdAt)[0].id;
        }

        const path: Message[] = [];
        while (currentId && msgMap.has(currentId)) {
          const msg = msgMap.get(currentId)!;
          path.unshift(msg);
          currentId = msg.parentId;
        }
        setMessages(path);

        const sibMap: Record<string, Message[]> = {};
        for (const msg of path) {
          const siblings = allMessages.filter((m: Message) => m.parentId === msg.parentId);
          if (siblings.length > 1) {
            sibMap[msg.id] = siblings.sort((a: Message, b: Message) => a.createdAt - b.createdAt);
          }
        }
        setSiblingsMap(sibMap);
      }
    } catch (err: any) {
      console.error('Error loading data:', err);
      setError('Failed to load chat data.');
    } finally {
      loadingRef.current = false;
    }
  }, [id, user, selectedApiKeyId, setApiKeyId]);

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    loadData();
  }, [user, router, loadData]);

  const handleCreateNewChat = async () => {
    if (!user || !character) return;
    const newChat: Chat = {
      id: uuidv4(), characterId: character.id, userId: user.id,
      createdAt: Date.now(), updatedAt: Date.now(),
    };
    const firstMsg: Message = {
      id: uuidv4(), chatId: newChat.id, role: 'model',
      content: character.firstMessage, createdAt: Date.now(),
    };
    newChat.currentMessageId = firstMsg.id;
    await createChatWithMessage(newChat, firstMsg);
    setChat(newChat);
    setMessages([firstMsg]);
    setSiblingsMap({});
    setShowSettings(false);
    router.push(`/chat/${newChat.id}`);
  };

  const handleClearChat = async () => {
    if (!chat || !user || !character) return;
    if (!confirm('Очистить историю чата?')) return;
    const firstMsg: Message = {
      id: uuidv4(), chatId: chat.id, role: 'model',
      content: character.firstMessage, createdAt: Date.now(),
    };
    const updatedChat = { ...chat, currentMessageId: firstMsg.id, updatedAt: Date.now() };
    await batch([
      { store: 'messages', action: 'deleteByChat', data: { chatId: chat.id } },
    ]);
    await addMessage(firstMsg);
    await putChat(updatedChat);
    setChat(updatedChat);
    setMessages([firstMsg]);
    setSiblingsMap({});
    setShowSettings(false);
  };

  const handleDeleteChat = async () => {
    if (!chat || !user) return;
    if (!confirm('Удалить чат навсегда?')) return;
    await batch([
      { store: 'messages', action: 'deleteByChat', data: { chatId: chat.id } },
      { store: 'chats', action: 'delete', data: { id: chat.id } },
    ]);
    router.push('/chats');
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!confirm('Удалить сообщение?')) return;
    if (!chat) return;
    const msgToDelete = messages.find(m => m.id === messageId);
    if (!msgToDelete) return;

    await deleteMsgApi(messageId);
    if (chat.currentMessageId === messageId) {
      const updatedChat = { ...chat, currentMessageId: msgToDelete.parentId, updatedAt: Date.now() };
      await putChat(updatedChat);
      setChat(updatedChat);
    }
    await loadData();
  };

  const startEditing = (message: Message) => {
    setEditingMessageId(message.id);
    setEditContent(message.content);
  };

  const updateChatCurrentMessage = async (msgId: string) => {
    if (!chat) return;
    const updatedChat = { ...chat, currentMessageId: msgId, updatedAt: Date.now() };
    await putChat(updatedChat);
    setChat(updatedChat);
  };

  const handleSwitchVersion = async (messageId: string, direction: 'prev' | 'next') => {
    const siblings = siblingsMap[messageId];
    if (!siblings || !chat) return;
    const currentIndex = siblings.findIndex(s => s.id === messageId);
    let nextIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1;
    if (nextIndex < 0) nextIndex = siblings.length - 1;
    if (nextIndex >= siblings.length) nextIndex = 0;
    const nextMsg = siblings[nextIndex];

    const allMessages = (await getMessagesByChat(chat.id)) as Message[];
    let current: Message = nextMsg;
    while (true) {
      const children = allMessages.filter((m: Message) => m.parentId === current.id);
      if (children.length === 0) break;
      current = children.sort((a: Message, b: Message) => b.createdAt - a.createdAt)[0];
    }
    await updateChatCurrentMessage(current.id);
    await loadData();
  };

  const handleSaveEdit = async () => {
    if (!editingMessageId || !chat) return;
    const index = messages.findIndex(m => m.id === editingMessageId);
    if (index === -1) return;
    const originalMsg = messages[index];
    const newMsg: Message = {
      id: uuidv4(), chatId: chat.id, role: originalMsg.role,
      content: editContent, createdAt: Date.now(), parentId: originalMsg.parentId,
    };
    await addMessage(newMsg);
    const updatedChat = { ...chat, currentMessageId: newMsg.id, updatedAt: Date.now() };
    await putChat(updatedChat);
    setChat(updatedChat);
    setEditingMessageId(null);
    if (newMsg.role === 'user') {
      await generateAIResponse(messages.slice(0, index), newMsg);
    } else {
      await loadData();
    }
  };

  const handleRegenerate = async (index?: number) => {
    const targetIndex = index !== undefined ? index : messages.length - 1;
    if (isLoading || messages.length < 1) return;
    setError('');
    const targetMsg = messages[targetIndex];
    const userMsg = messages[targetIndex].role === 'user' ? targetMsg : messages[targetIndex - 1];
    if (!userMsg || userMsg.role !== 'user') return;
    await generateAIResponse(messages.slice(0, messages.indexOf(userMsg)), userMsg);
  };

  const handleContinue = async (index?: number) => {
    const targetIndex = index !== undefined ? index : messages.length - 1;
    if (isLoading || messages.length === 0) return;
    const targetMsg = messages[targetIndex];
    if (targetMsg.role !== 'model') return;
    setIsLoading(true);
    setError('');
    try {
      const apiKey = apiKeys.find(k => k.id === selectedApiKeyId);
      if (!apiKey) throw new Error('Выберите API ключ в настройках.');
      const ai = new GoogleGenAI({ apiKey: apiKey.key });
      const systemInstruction = buildSystemPrompt(character!);
      const history = messages.slice(0, targetIndex + 1);
      const contents = [
        ...history.map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] })),
        { role: 'user', parts: [{ text: '[SYSTEM: Continue. Do not repeat.]' }] }
      ];
      const responseStream = await ai.models.generateContentStream({
        model: selectedModel, contents,
        config: { systemInstruction, temperature: 0.9, topP: 0.95, topK: 40 }
      });
      let fullText = targetMsg.content;
      for await (const chunk of responseStream) {
        if (chunk.text) {
          fullText += chunk.text;
          setMessages(prev => prev.map(m => m.id === targetMsg.id ? { ...m, content: fullText } : m));
        }
      }
      await putMessage({ ...targetMsg, content: fullText });
    } catch (err: any) {
      setError(err.message || 'Ошибка.');
    } finally {
      setIsLoading(false);
    }
  };

  const generateAIResponse = async (history: Message[], userMessage: Message) => {
    const apiKey = apiKeys.find(k => k.id === selectedApiKeyId);
    if (!apiKey) { setError('Выберите API ключ в настройках.'); setShowSettings(true); return; }
    setIsLoading(true);
    setError('');
    try {
      const ai = new GoogleGenAI({ apiKey: apiKey.key });
      const systemInstruction = buildSystemPrompt(character!);
      const contents = [
        ...history.map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] })),
        { role: 'user', parts: [{ text: userMessage.content }] }
      ];
      const responseStream = await ai.models.generateContentStream({
        model: selectedModel, contents,
        config: { systemInstruction, temperature: 0.9, topP: 0.95, topK: 40 }
      });
      let fullText = '';
      const placeholderId = uuidv4();
      const placeholderMsg: Message = { id: placeholderId, chatId: chat!.id, role: 'model', content: '', createdAt: Date.now(), parentId: userMessage.id };
      setMessages([...history, userMessage, placeholderMsg]);
      for await (const chunk of responseStream) {
        if (chunk.text) {
          fullText += chunk.text;
          setMessages(prev => prev.map(m => m.id === placeholderId ? { ...m, content: fullText } : m));
        }
      }
      if (!fullText) throw new Error('Пустой ответ.');
      const finalMsg = { ...placeholderMsg, content: fullText };
      await addMessage(finalMsg);
      const updatedChat = { ...chat!, currentMessageId: finalMsg.id, updatedAt: Date.now() };
      await putChat(updatedChat);
      setChat(updatedChat);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Ошибка генерации.');
      setMessages([...history, userMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || !chat || !character || !user || isLoading) return;
    setError('');
    const userMessage: Message = {
      id: uuidv4(), chatId: chat.id, role: 'user', content: input, createdAt: Date.now(),
      parentId: messages.length > 0 ? messages[messages.length - 1].id : undefined,
    };
    setMessages(prev => [...prev, userMessage]);
    const currentHistory = [...messages];
    setInput('');
    await addMessage(userMessage);
    const updatedChat = { ...chat, currentMessageId: userMessage.id, updatedAt: Date.now() };
    await putChat(updatedChat);
    setChat(updatedChat);
    await generateAIResponse(currentHistory, userMessage);
  };

  if (!mounted) {
    return (
      <div className="flex items-center justify-center h-screen bg-zinc-950">
        <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
      </div>
    );
  }

  if (!character) {
    return (
      <div className="flex items-center justify-center h-screen bg-zinc-950">
        {error ? (
          <div className="text-center text-red-500">
            <AlertCircle className="w-8 h-8 mx-auto mb-2" />
            <p>{error}</p>
          </div>
        ) : (
          <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-zinc-950 to-zinc-900">
      <header className="flex-none bg-zinc-900 border-b border-zinc-800">
        <div className="flex items-center justify-between h-12 px-3">
          <div className="flex items-center gap-3">
            <Link href="/chats" className="p-1.5 text-zinc-400 hover:text-white">
              <ChevronLeft className="w-5 h-5" />
            </Link>
            {character.avatar ? (
              <div className="relative w-8 h-8 rounded-lg overflow-hidden">
                <Image src={character.avatar} alt={character.name} fill className="object-cover" referrerPolicy="no-referrer" unoptimized={character.avatar.startsWith('data:')} />
              </div>
            ) : (
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-sm">
                {character.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="text-sm font-semibold text-white">{character.name}</h1>
              <div className="flex items-center gap-1">
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                <span className="text-[10px] text-emerald-400">Online</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => setShowSettings(!showSettings)} className={`p-2 rounded-lg ${showSettings ? 'bg-purple-500 text-white' : 'text-zinc-400 hover:text-white'}`}>
              <SettingsIcon className="w-5 h-5" />
            </button>
            <button onClick={() => setShowMenu(!showMenu)} className="p-2 text-zinc-400 hover:text-white rounded-lg">
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 min-h-0 flex flex-col">
        <div className="max-w-3xl w-full mx-auto p-3 md:p-6 flex-1 overflow-y-auto">
          {apiKeys.length === 0 && <AccessSetupCard />}

          <AnimatePresence>
            {messages.map((msg, index) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex flex-col mb-4 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                {msg.role === 'model' && (
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-5 h-5 rounded-md bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                      <Sparkles className="w-3 h-3 text-white" />
                    </div>
                    <span className="text-xs font-semibold text-purple-400">{character.name}</span>
                  </div>
                )}
                <div className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-4 py-2.5 ${msg.role === 'user' ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white' : 'bg-zinc-800 text-zinc-300 border border-zinc-700'}`}>
                  {editingMessageId === msg.id ? (
                    <div className="space-y-2">
                      <textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} className="w-full bg-zinc-900 border border-zinc-600 rounded-lg p-2 text-sm text-white resize-none min-h-[80px]" />
                      <div className="flex justify-end gap-2">
                        <button onClick={() => setEditingMessageId(null)} className="p-1.5 text-zinc-400 hover:text-white"><X className="w-4 h-4" /></button>
                        <button onClick={handleSaveEdit} className="p-1.5 text-emerald-400 hover:text-emerald-300"><Check className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ) : (
                    <div className="prose prose-invert prose-sm max-w-none">
                      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>{msg.content}</ReactMarkdown>
                    </div>
                  )}
                </div>
                {!editingMessageId && (
                  <div className={`flex items-center gap-1 mt-1 ${msg.role === 'user' ? 'mr-2' : 'ml-2'}`}>
                    {siblingsMap[msg.id] && (
                      <div className="flex items-center gap-1 bg-zinc-800 rounded-full px-2 py-0.5">
                        <button onClick={() => handleSwitchVersion(msg.id, 'prev')} className="p-0.5 text-zinc-500 hover:text-white"><ChevronLeft className="w-3 h-3" /></button>
                        <span className="text-[10px] text-zinc-400">{siblingsMap[msg.id].findIndex(s => s.id === msg.id) + 1}/{siblingsMap[msg.id].length}</span>
                        <button onClick={() => handleSwitchVersion(msg.id, 'next')} className="p-0.5 text-zinc-500 hover:text-white"><ChevronRight className="w-3 h-3" /></button>
                      </div>
                    )}
                    <button onClick={() => startEditing(msg)} className="p-1 text-zinc-500 hover:text-white opacity-0 group-hover:opacity-100"><Edit2 className="w-3 h-3" /></button>
                    <button onClick={() => handleDeleteMessage(msg.id)} className="p-1 text-zinc-500 hover:text-red-400"><Trash2 className="w-3 h-3" /></button>
                    {msg.role === 'model' && (
                      <>
                        <button onClick={() => handleRegenerate(index)} className="p-1 text-zinc-500 hover:text-emerald-400"><RotateCcw className="w-3 h-3" /></button>
                        <button onClick={() => handleContinue(index)} className="p-1 text-zinc-500 hover:text-blue-400"><Play className="w-3 h-3" /></button>
                      </>
                    )}
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>

          {isLoading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start mb-4">
              <div className="bg-zinc-800 border border-zinc-700 rounded-2xl px-4 py-2.5 flex items-center gap-1.5">
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{animationDelay: '0.15s'}} />
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{animationDelay: '0.3s'}} />
              </div>
            </motion.div>
          )}

          {error && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-4 text-center">
              <div className="inline-flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-2 rounded-xl mb-2">
                <AlertCircle className="w-4 h-4" />
                {error}
              </div>
              <button onClick={() => handleRegenerate()} className="text-sm text-zinc-400 hover:text-white">
                Повторить
              </button>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className="flex-none bg-zinc-900 border-t border-zinc-800 p-2 md:p-4 pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-3xl mx-auto">
          {apiKeys.length === 0 ? (
            <button onClick={() => setShowSettings(true)} className="w-full bg-zinc-800 border border-zinc-700 rounded-xl p-3 text-center text-purple-400 text-sm">
              НАЖМИТЕ, ЧТОБЫ ДОБАВИТЬ КЛЮЧ API
            </button>
          ) : (
            <form onSubmit={handleSend} autoComplete="off" className="relative">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                placeholder="Напишите сообщение..."
                className="w-full bg-zinc-800 border border-zinc-700 rounded-xl pl-4 pr-12 py-3 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none min-h-[48px] max-h-32"
                rows={1}
                style={{ height: 'auto' }}
                onInput={(e) => { const t = e.target as HTMLTextAreaElement; t.style.height = 'auto'; t.style.height = `${Math.min(t.scrollHeight, 128)}px`; }}
              />
              <button type="submit" disabled={!input.trim() || isLoading} className="absolute right-2 bottom-2 p-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg disabled:opacity-40">
                <Send className="w-4 h-4" />
              </button>
            </form>
          )}
          {apiKeys.length > 0 && <p className="hidden sm:block text-center text-[10px] text-zinc-600 mt-2">Enter для отправки, Shift+Enter для новой строки</p>}
        </div>
      </div>

      {showMenu && (
        <>
          <div className="fixed inset-0 bg-black/50 z-40" onClick={() => setShowMenu(false)} />
          <div className="fixed right-2 top-14 bg-zinc-900 border border-zinc-700 rounded-xl shadow-xl z-50 w-48 overflow-hidden">
            <button onClick={() => { handleCreateNewChat(); setShowMenu(false); }} className="flex items-center gap-3 w-full px-4 py-3 text-sm text-zinc-300 hover:bg-zinc-800">
              <PlusCircle className="w-4 h-4 text-emerald-400" />
              <span>Новый чат</span>
            </button>
            <button onClick={() => { handleClearChat(); setShowMenu(false); }} className="flex items-center gap-3 w-full px-4 py-3 text-sm text-zinc-300 hover:bg-zinc-800">
              <RotateCcw className="w-4 h-4 text-blue-400" />
              <span>Очистить историю</span>
            </button>
            <div className="border-t border-zinc-800" />
            <button onClick={() => { handleDeleteChat(); setShowMenu(false); }} className="flex items-center gap-3 w-full px-4 py-3 text-sm text-red-400 hover:bg-zinc-800">
              <Trash2 className="w-4 h-4" />
              <span>Удалить чат</span>
            </button>
          </div>
        </>
      )}

      <AnimatePresence>
        {showSettings && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/70 z-40" onClick={() => setShowSettings(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="fixed inset-2 md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-[420px] bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl z-50 overflow-hidden max-h-[80vh] overflow-y-auto">
              <div className="p-4 md:p-6">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
                      <SettingsIcon className="w-5 h-5 text-white/70" />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-white">Настройки</h2>
                      <p className="text-xs text-white/40">Быстрый доступ</p>
                    </div>
                  </div>
                  <button onClick={() => setShowSettings(false)} className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-white/50 hover:text-white flex items-center justify-center">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-5">
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Zap className="w-3.5 h-3.5 text-amber-400" />
                      <p className="text-[11px] font-medium text-white/40 uppercase tracking-wider">Модель ИИ</p>
                    </div>
                    <div className="space-y-1.5">
                      {models.map((m) => (
                        <button key={m.id} onClick={() => setModel(m.id)} className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-sm ${selectedModel === m.id ? 'bg-amber-500/20 border border-amber-500/30 text-white' : 'bg-white/5 border border-transparent text-white/60 hover:bg-white/5'}`}>
                          <div className="flex items-center gap-3">
                            <div className={`w-2 h-2 rounded-full ${m.id.includes('2.5') ? 'bg-amber-400' : m.id.includes('3.1') ? 'bg-purple-400' : 'bg-blue-400'}`} />
                            <span>{m.name}</span>
                          </div>
                          {selectedModel === m.id && <Check className="w-4 h-4 text-amber-400" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Key className="w-3.5 h-3.5 text-blue-400" />
                      <p className="text-[11px] font-medium text-white/40 uppercase tracking-wider">API Ключ</p>
                    </div>
                    {apiKeys.length === 0 ? (
                      <Link href="/settings" className="flex items-center justify-center gap-2 py-3.5 rounded-xl border border-dashed border-white/20 text-white/50 hover:text-white text-sm">
                        <PlusCircle className="w-4 h-4" />
                        <span>Добавить ключ</span>
                      </Link>
                    ) : (
                      <div className="space-y-1.5">
                        {apiKeys.slice(0, 3).map((k) => (
                          <button key={k.id} onClick={() => setApiKeyId(k.id)} className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-sm ${selectedApiKeyId === k.id ? 'bg-blue-500/20 border border-blue-500/30 text-white' : 'bg-white/5 border border-transparent text-white/60 hover:bg-white/5'}`}>
                            <span>{k.name}</span>
                            {selectedApiKeyId === k.id && <Check className="w-4 h-4 text-blue-400" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <User className="w-3.5 h-3.5 text-emerald-400" />
                      <p className="text-[11px] font-medium text-white/40 uppercase tracking-wider">Игровой профиль</p>
                    </div>
                    {profiles.length === 0 ? (
                      <Link href="/my-profiles" className="flex items-center justify-center gap-2 py-3.5 rounded-xl border border-dashed border-white/20 text-white/50 hover:text-white text-sm">
                        <PlusCircle className="w-4 h-4" />
                        <span>Создать профиль</span>
                      </Link>
                    ) : (
                      <div className="space-y-1.5">
                        {profiles.slice(0, 3).map((p: Profile) => (
                          <button key={p.id} onClick={() => setSelectedProfileId(p.id)} className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-sm ${selectedProfileId === p.id ? 'bg-emerald-500/20 border border-emerald-500/30 text-white' : 'bg-white/5 border border-transparent text-white/60 hover:bg-white/5'}`}>
                            <div className="flex items-center gap-2">
                              <span>{p.gender === 'Мужской' ? '♂' : p.gender === 'Женский' ? '♀' : '⚥'}</span>
                              <span>{p.name}</span>
                            </div>
                            {selectedProfileId === p.id && <Check className="w-4 h-4 text-emerald-400" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-white/5">
                  <Link href="/settings" onClick={() => setShowSettings(false)} className="flex items-center justify-center gap-2 py-3 rounded-xl bg-white/5 border border-white/10 text-white/60 hover:text-white text-sm">
                    <span>Все настройки</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
