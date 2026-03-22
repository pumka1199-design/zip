'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getDB, Character } from '@/lib/api-db';
import { useAuthStore } from '@/lib/store';
import { formatCharacterText } from '@/lib/utils';
import { v4 as uuidv4 } from 'uuid';
import { Save, ArrowLeft, Image as ImageIcon, Sparkles, User, Users, Crown, Heart, Star, Zap, Shield, Flame, Info, MoreVertical, MessageCircle, X, ChevronDown, ChevronUp } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'motion/react';
import { TAG_CATEGORIES, TAG_GROUPING, getTagStyle, parseTags, formatTag } from '@/lib/tags';

interface CharacterFormProps {
  initialData?: Character;
  isEditing?: boolean;
}

export function CharacterForm({ initialData, isEditing = false }: CharacterFormProps) {
  const [name, setName] = useState(initialData?.name || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [personality, setPersonality] = useState(initialData?.personality || '');
  const [scenario, setScenario] = useState(initialData?.scenario || '');
  const [firstMessage, setFirstMessage] = useState(initialData?.firstMessage || '');
  const [avatar, setAvatar] = useState(initialData?.avatar || '');
  const [isPublic, setIsPublic] = useState(initialData?.isPublic === 1);
  const [hidePersonality, setHidePersonality] = useState(initialData?.hidePersonality === 1);
  const [hideScenario, setHideScenario] = useState(initialData?.hideScenario === 1);
  const [tags, setTags] = useState(initialData?.tags || '');
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const router = useRouter();
  const { user } = useAuthStore();

  useEffect(() => {
    if (!user) {
      router.push('/login');
    }
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name || !description || !firstMessage) {
      setError('Name, description, and first message are required.');
      return;
    }

    setIsSaving(true);
    try {
      const db = await getDB();
      if (!db || !user) return;

      const character: Character = {
        id: initialData?.id || uuidv4(),
        name,
        description,
        personality,
        scenario,
        firstMessage,
        avatar,
        isPublic: isPublic ? 1 : 0,
        hidePersonality: hidePersonality ? 1 : 0,
        hideScenario: hideScenario ? 1 : 0,
        tags,
        creatorId: user.id,
        createdAt: initialData?.createdAt || Date.now(),
      };

      const tx = db.transaction('characters', 'readwrite');
      if (isEditing) {
        await tx.store.put(character);
      } else {
        await tx.store.add(character);
      }
      await tx.done;

      router.push('/my-characters');
    } catch (err) {
      console.error(err);
      setError('Failed to save character.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatar(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Parse tags for preview
  const tagsArray = tags ? tags.split(',').slice(0, 3) : [];

  if (!user) return null;

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link href="/my-characters" className="inline-flex items-center text-sm text-zinc-400 hover:text-white transition-colors mb-4">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Назад к моим персонажам
          </Link>
          <h1 className="text-3xl md:text-4xl font-bold">
            <span className="bg-gradient-to-r from-white via-purple-200 to-pink-200 bg-clip-text text-transparent">
              {isEditing ? 'Редактировать персонажа' : 'Создать персонажа'}
            </span>
          </h1>
          <p className="text-zinc-400 mt-2 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-400" />
            Создай уникального AI-компаньона
          </p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-4 rounded-xl mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Preview Card */}
            <div className="lg:col-span-1 flex justify-center">
              <div className="sticky top-24 w-full max-w-[280px]">
                <h3 className="text-sm font-medium text-zinc-400 mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                  Предпросмотр карточки
                </h3>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="relative bg-[#111119] rounded-xl overflow-hidden border border-zinc-800/50 shadow-xl"
                >
                  {/* Image section */}
                  <div className="relative aspect-[4/5] overflow-hidden">
                    {avatar ? (
                      <Image 
                        src={avatar} 
                        alt="Preview" 
                        fill
                        className="object-cover"
                        referrerPolicy="no-referrer"
                        unoptimized={avatar.startsWith('data:')}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-900/50 to-pink-900/50">
                        <span className="text-6xl font-bold text-white/30">
                          {name ? name.charAt(0).toUpperCase() : '?'}
                        </span>
                      </div>
                    )}
                    
                    {/* Info icon */}
                    <div className="absolute top-2 right-2">
                      <div className="w-6 h-6 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center border border-white/10">
                        <Info className="w-3.5 h-3.5 text-zinc-300" />
                      </div>
                    </div>
                  </div>
                  
                  {/* Content */}
                  <div className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="text-base font-bold text-white truncate flex-1 pr-2">
                        {name || 'Имя персонажа'}
                      </h3>
                      <MoreVertical className="w-5 h-5 text-zinc-500" />
                    </div>
                    
                    <p className="text-sm text-purple-400 mb-2">
                      @{user?.username || 'username'}
                    </p>
                    
                    <div 
                      className="text-xs text-zinc-300 line-clamp-3 mb-3 min-h-[40px] max-h-[60px] [&_strong]:font-bold [&_em]:italic [&_.bg-amber-900\/30]:bg-amber-900/30 [&_.bg-amber-900\/30]:px-1 [&_.bg-amber-900\/30]:rounded"
                      style={{ overflowWrap: 'anywhere' }}
                      dangerouslySetInnerHTML={{ __html: formatCharacterText(description || 'Описание персонажа...') }}
                    />
                    
                    {tagsArray.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {tagsArray.map((tag: string, idx: number) => {
                          const style = getTagStyle(tag);
                          const Icon = style.icon;
                          return (
                            <span 
                              key={idx} 
                              className={`inline-flex items-center gap-1 px-2 py-1 ${style.bg} rounded-lg text-xs font-medium ${style.text}`}
                            >
                              <Icon className="w-3 h-3" />
                              {tag.trim()}
                            </span>
                          );
                        })}
                      </div>
                    )}
                    
                    <div className="flex items-center gap-4 text-xs text-zinc-500">
                      <div className="flex items-center gap-1">
                        <MessageCircle className="w-4 h-4 text-zinc-400" />
                        <span>0</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Heart className="w-4 h-4 text-pink-400" />
                        <span>0</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>

            {/* Form Fields */}
            <div className="lg:col-span-2 space-y-6">
              {/* Basic Info Section */}
              <div className="bg-[#111119] border border-zinc-800/50 rounded-xl p-6 space-y-5">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <User className="w-5 h-5 text-purple-400" />
                  Основная информация
                </h2>
                
                {/* Avatar Upload */}
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Аватар</label>
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-xl border-2 border-dashed border-zinc-700 bg-zinc-900/50 flex items-center justify-center overflow-hidden relative group cursor-pointer">
                      {avatar ? (
                        <Image 
                          src={avatar} 
                          alt="Avatar" 
                          fill 
                          className="object-cover" 
                          referrerPolicy="no-referrer"
                          unoptimized={avatar.startsWith('data:')}
                        />
                      ) : (
                        <div className="flex flex-col items-center text-zinc-500">
                          <ImageIcon className="w-6 h-6 mb-1" />
                          <span className="text-[10px]">Загрузить</span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <span className="text-white text-xs font-medium">Изменить</span>
                      </div>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleImageUpload} 
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-zinc-500">Квадратные изображения работают лучше всего. Макс. 2MB.</p>
                    </div>
                  </div>
                </div>

                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Имя персонажа *</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all"
                    placeholder="Например: Алиса, Эльфийская воительница"
                    required
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Краткое описание *</label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all"
                    placeholder="Краткое описание персонажа"
                    required
                  />
                </div>

                {/* Tags */}
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Теги</label>
                  <div className="space-y-2">
                    {/* Selected Tags */}
                    {parseTags(tags).length > 0 && (
                      <div className="flex flex-wrap gap-2 p-3 bg-zinc-900/50 border border-zinc-800 rounded-xl">
                        {parseTags(tags).map((tag) => {
                          const style = getTagStyle(tag);
                          const Icon = style.icon;
                          return (
                            <motion.button
                              key={tag}
                              initial={{ scale: 0.8, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={{ scale: 0.8, opacity: 0 }}
                              type="button"
                              onClick={() => {
                                const newTags = parseTags(tags).filter(t => t !== tag).join(', ');
                                setTags(newTags);
                              }}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 ${style.bg} ${style.text} rounded-lg text-xs font-medium group hover:brightness-110 transition-all`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                              {formatTag(tag)}
                              <X className="w-3 h-3 opacity-60 group-hover:opacity-100 transition-opacity" />
                            </motion.button>
                          );
                        })}
                      </div>
                    )}
                    
                    {/* Category Accordions */}
                    <div 
                      className="border border-zinc-800 rounded-xl overflow-hidden bg-[#0a0a10]/50"
                      onClick={(e) => {
                        if (e.target === e.currentTarget) {
                          setExpandedCategories(new Set());
                        }
                      }}
                    >
                      {(Object.entries(TAG_CATEGORIES) as [keyof typeof TAG_CATEGORIES, string][]).map(([key, label]) => {
                        const isExpanded = expandedCategories.has(key);
                        const categoryTags = TAG_GROUPING[key] || [];
                        const selectedInCategory = parseTags(tags).filter((t: string) => categoryTags.includes(t));
                        
                        return (
                          <div key={key} className="border-b border-zinc-800/50 last:border-b-0">
                            <button
                              type="button"
                              onClick={() => {
                                setExpandedCategories(prev => {
                                  if (prev.has(key)) {
                                    return new Set();
                                  }
                                  return new Set([key]);
                                });
                              }}
                              className="w-full flex items-center justify-between px-4 py-3 hover:bg-zinc-800/30 transition-colors text-left"
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-zinc-200">{label}</span>
                                {selectedInCategory.length > 0 && (
                                  <span className="px-1.5 py-0.5 bg-purple-500/30 text-purple-300 text-[10px] font-medium rounded">
                                    {selectedInCategory.length}
                                  </span>
                                )}
                              </div>
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4 text-zinc-500" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-zinc-500" />
                              )}
                            </button>
                            
                            <AnimatePresence>
                              {isExpanded && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.2 }}
                                  className="overflow-hidden"
                                >
                                  <div className="px-4 pt-3 pb-3 flex flex-wrap gap-2">
                                    {categoryTags.map((tag: string) => {
                                      const isSelected = parseTags(tags).includes(tag);
                                      const style = getTagStyle(tag);
                                      const Icon = style.icon;
                                      
                                      return (
                                        <button
                                          key={tag}
                                          type="button"
                                          onClick={() => {
                                            if (isSelected) {
                                              setTags(parseTags(tags).filter(t => t !== tag).join(', '));
                                            } else {
                                              setTags([...parseTags(tags), tag].join(', '));
                                            }
                                          }}
                                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                                            isSelected
                                              ? `${style.bg} ${style.text} ring-1 ring-purple-500/50`
                                              : 'bg-zinc-700/50 text-zinc-200 border border-zinc-600/30 hover:bg-zinc-600/50'
                                          }`}
                                        >
                                          <Icon className="w-3.5 h-3.5" />
                                          {formatTag(tag)}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Character Definition Section */}
              <div className="bg-[#111119] border border-zinc-800/50 rounded-xl p-6 space-y-5">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-pink-400" />
                  Определение персонажа
                </h2>
                
                {/* Personality */}
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Личность и черты</label>
                  <p className="text-xs text-zinc-500 mb-2">Опишите как персонаж ведёт себя, говорит и думает.</p>
                  <div className="bg-violet-500/10 border border-violet-500/20 rounded-lg p-2 mb-2 text-[10px] text-violet-300">
                    <span className="font-medium">Подсказка:</span> <strong>**жирный**</strong>, <em>*курсив*</em>, <span className="font-bold italic">***оба***</span>, <span className="bg-amber-900/40 px-1 rounded">==выделение==</span>
                  </div>
                  <textarea
                    value={personality}
                    onChange={(e) => setPersonality(e.target.value)}
                    rows={4}
                    className="w-full bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all resize-y"
                    placeholder="Например: **Сильный воин.** Говорит *короткими фразами*."
                  />
                </div>

                {/* Scenario */}
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Сценарий и мир</label>
                  <p className="text-xs text-zinc-500 mb-2">Какая обстановка? Что происходит прямо сейчас?</p>
                  <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-2 mb-2 text-[10px] text-blue-300">
                    <span className="font-medium">Подсказка:</span> <strong>**жирный**</strong>, <em>*курсив*</em>, <span className="font-bold italic">***оба***</span>, <span className="bg-amber-900/40 px-1 rounded">==выделение==</span>
                  </div>
                  <textarea
                    value={scenario}
                    onChange={(e) => setScenario(e.target.value)}
                    rows={4}
                    className="w-full bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all resize-y"
                    placeholder="Например: Мы в **фэнтезийном tavern**. Персонаж только что встретил пользователя."
                  />
                </div>

                {/* First Message */}
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Первое сообщение *</label>
                  <p className="text-xs text-zinc-500 mb-2">Открывающее сообщение персонажа для начала чата.</p>
                  <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-2 mb-2 text-[10px] text-amber-300">
                    <span className="font-medium">Подсказка:</span> <em>*действия*</em>, <strong>**речь**</strong>, <span className="bg-amber-900/40 px-1 rounded">==системные указания==</span> (например: ==персонаж злится==)
                  </div>
                  <textarea
                    value={firstMessage}
                    onChange={(e) => setFirstMessage(e.target.value)}
                    rows={4}
                    className="w-full bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all resize-y"
                    placeholder="*Поднимаю голову от напитка* **Что тебе нужно, stranger?**"
                    required
                  />
                </div>
              </div>

              {/* Settings Section */}
              <div className="bg-[#111119] border border-zinc-800/50 rounded-xl p-6 space-y-4">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Shield className="w-5 h-5 text-cyan-400" />
                  Настройки
                </h2>
                
                <div className="space-y-4">
                  <label className="flex items-center justify-between cursor-pointer group p-3 rounded-lg hover:bg-zinc-800/30 transition-colors">
                    <span className="text-sm text-zinc-300 group-hover:text-white transition-colors">Публичный персонаж (виден в каталоге)</span>
                    <div className="relative">
                      <input
                        type="checkbox"
                        checked={isPublic}
                        onChange={(e) => setIsPublic(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-zinc-700 rounded-full peer-checked:bg-purple-600 transition-colors"></div>
                      <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-5"></div>
                    </div>
                  </label>

                  <label className="flex items-center justify-between cursor-pointer group p-3 rounded-lg hover:bg-zinc-800/30 transition-colors">
                    <span className="text-sm text-zinc-300 group-hover:text-white transition-colors">Скрыть личность от других</span>
                    <div className="relative">
                      <input
                        type="checkbox"
                        checked={hidePersonality}
                        onChange={(e) => setHidePersonality(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-zinc-700 rounded-full peer-checked:bg-purple-600 transition-colors"></div>
                      <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-5"></div>
                    </div>
                  </label>

                  <label className="flex items-center justify-between cursor-pointer group p-3 rounded-lg hover:bg-zinc-800/30 transition-colors">
                    <span className="text-sm text-zinc-300 group-hover:text-white transition-colors">Скрыть сценарий от других</span>
                    <div className="relative">
                      <input
                        type="checkbox"
                        checked={hideScenario}
                        onChange={(e) => setHideScenario(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-zinc-700 rounded-full peer-checked:bg-purple-600 transition-colors"></div>
                      <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-5"></div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-xl hover:from-purple-400 hover:to-pink-400 transition-all shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save className="w-5 h-5" />
                  <span>{isSaving ? 'Сохранение...' : 'Сохранить персонажа'}</span>
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}