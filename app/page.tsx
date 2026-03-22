'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { getPublicCharacters, Character } from '@/lib/api-db';
import { useAuthStore } from '@/lib/store';
import { Search, Sparkles, Zap, X, Filter, ChevronDown, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import CharacterCard from '@/components/CharacterCard';
import { TAG_CATEGORIES, TAG_GROUPING, getTagStyle, parseTags, formatTag, ALL_TAGS } from '@/lib/tags';

export default function Catalog() {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [search, setSearch] = useState('');
  const [selectedTags, setSelectedTags] = useState<Set<string>>(new Set());
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const filtersRef = useRef<HTMLDivElement>(null);
  const filterBtnRef = useRef<HTMLButtonElement>(null);
  const { user } = useAuthStore();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        filtersOpen &&
        filtersRef.current &&
        !filtersRef.current.contains(e.target as Node) &&
        filterBtnRef.current &&
        !filterBtnRef.current.contains(e.target as Node)
      ) {
        setFiltersOpen(false);
        setExpandedCategory(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [filtersOpen]);

  useEffect(() => {
    getPublicCharacters().then(setCharacters).catch(console.error);
  }, []);

  const filtered = search
    ? characters.filter(c =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.description.toLowerCase().includes(search.toLowerCase()) ||
        (c.tags && c.tags.toLowerCase().includes(search.toLowerCase()))
      )
    : characters;

  const finalFiltered = selectedTags.size > 0
    ? filtered.filter(c => {
        const charTags = parseTags(c.tags || '');
        return Array.from(selectedTags).every(tag => charTags.includes(tag));
      })
    : filtered;

  return (
    <div className="p-2.5 md:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 md:mb-8 gap-3">
          <div>
            <h1 className="text-xl md:text-4xl font-bold">
              <span className="bg-gradient-to-r from-white via-purple-200 to-pink-200 bg-clip-text text-transparent">
                Каталог персонажей
              </span>
            </h1>
            <p className="text-zinc-400 mt-1 md:mt-2 text-xs md:text-base flex items-center gap-2">
              <Sparkles className="w-3 h-3 md:w-4 md:h-4 text-purple-400" />
              Найди своего идеального AI-компаньона
            </p>
          </div>
          
          <div className="relative w-full md:w-80">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 md:h-5 md:w-5 text-zinc-500" />
            </div>
            <input
              type="text"
              className="w-full pl-9 pr-3 py-2 md:pl-12 md:pr-4 md:py-3 bg-zinc-900/80 border border-zinc-700/50 rounded-xl md:rounded-2xl text-sm md:text-base text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 backdrop-blur-sm transition-all"
              placeholder="Поиск персонажей..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              suppressHydrationWarning
            />
          </div>
        </div>

        <div className="flex items-center gap-2 mb-3 md:mb-6 text-xs md:text-sm text-zinc-400">
          <Zap className="w-4 h-4 text-yellow-400" />
          <span>Найдено {finalFiltered.length} персонажей</span>
        </div>

        {/* Tag Filters */}
        <div className="mb-4 md:mb-6">
          {/* Active Filters */}
          <AnimatePresence mode="popLayout">
            {selectedTags.size > 0 && (
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Filter className="w-4 h-4 text-white" />
                  Фильтры:
                </span>
                {Array.from(selectedTags).map(tag => {
                  const style = getTagStyle(tag);
                  const Icon = style.icon;
                  return (
                    <motion.button
                      key={tag}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2, ease: 'easeOut' }}
                      onClick={() => {
                        const next = new Set(selectedTags);
                        next.delete(tag);
                        setSelectedTags(next);
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 ${style.bg} ${style.text} rounded-lg text-xs font-medium hover:brightness-110 transition-all`}
                    >
                      <Icon className="w-3 h-3" />
                      {formatTag(tag)}
                      <X className="w-2.5 h-2.5 opacity-70" />
                    </motion.button>
                  );
                })}
                <button
                  onClick={() => setSelectedTags(new Set())}
                  className="text-xs text-red-400 hover:text-red-300 font-medium transition-colors"
                >
                  Сбросить всё
                </button>
              </div>
            )}
          </AnimatePresence>

          {/* Filter Button */}
          <button
            ref={filterBtnRef}
            onClick={() => setFiltersOpen(!filtersOpen)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
              selectedTags.size > 0 || filtersOpen
                ? 'bg-purple-500/30 text-white ring-1 ring-purple-500/50'
                : 'bg-zinc-800/50 text-white hover:bg-zinc-700/50 hover:text-white'
            }`}
          >
            <Filter className="w-4 h-4" />
            Фильтры
            {selectedTags.size > 0 && (
              <span className="ml-1 px-1.5 py-0.5 bg-purple-500 text-white text-xs rounded-full">
                {selectedTags.size}
              </span>
            )}
            {filtersOpen ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>

          {/* Filters Panel */}
          <AnimatePresence>
            {filtersOpen && (
              <motion.div
                ref={filtersRef}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
              >
                <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-4 mt-2">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-zinc-200">🏷️ Теги</span>
                    <button
                      onClick={() => setSelectedTags(new Set())}
                      className="text-xs px-3 py-1.5 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 hover:text-red-300 transition-all border border-red-500/20"
                    >
                      Сбросить
                    </button>
                  </div>
                  
                  {Object.entries(TAG_CATEGORIES).map(([key, label]) => (
                    <div key={key} className="mb-3">
                      <button
                        onClick={() => setExpandedCategory(expandedCategory === key ? null : key)}
                        className="flex items-center justify-between w-full p-2 hover:bg-zinc-800/50 rounded-lg transition-colors"
                      >
                        <span className="text-sm font-medium text-zinc-300">{label}</span>
                        {expandedCategory === key ? (
                          <ChevronDown className="w-4 h-4 text-zinc-500" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-zinc-500" />
                        )}
                      </button>
                      {expandedCategory === key && (
                        <div className="flex flex-wrap gap-2 pt-2 pl-2">
                          {(TAG_GROUPING[key as keyof typeof TAG_GROUPING] || []).map(tag => {
                            const isSelected = selectedTags.has(tag);
                            const style = getTagStyle(tag);
                            const Icon = style.icon;
                            return (
                              <button
                                key={tag}
                                onClick={() => {
                                  const next = new Set(selectedTags);
                                  if (isSelected) {
                                    next.delete(tag);
                                  } else {
                                    next.add(tag);
                                  }
                                  setSelectedTags(next);
                                }}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                                  isSelected
                                    ? `${style.bg} ${style.text} ring-1 ring-purple-500/50`
                                    : 'bg-zinc-700 text-zinc-200 border border-zinc-600 hover:bg-zinc-600'
                                }`}
                              >
                                <Icon className="w-3.5 h-3.5" />
                                {formatTag(tag)}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {finalFiltered.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12 md:py-20 rounded-2xl md:rounded-3xl bg-gradient-to-b from-zinc-900/50 to-zinc-900/30 border border-zinc-800/50 backdrop-blur-sm"
          >
            <div className="w-14 h-14 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
              <Search className="w-7 h-7 md:w-10 md:h-10 text-zinc-600" />
            </div>
            <p className="text-base md:text-xl text-zinc-400 mb-2">Персонажи не найдены</p>
            <p className="text-zinc-500">Попробуйте изменить поисковый запрос</p>
            {user && (
              <Link href="/my-characters/new" className="inline-flex items-center gap-2 mt-6 px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-xl hover:from-purple-400 hover:to-pink-400 transition-all shadow-lg shadow-purple-500/25">
                <Sparkles className="w-4 h-4" />
                Создать персонажа
              </Link>
            )}
          </motion.div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2 md:gap-6 items-stretch">
            {finalFiltered.map((char, i) => (
              <CharacterCard key={char.id} char={char} index={i} />
            ))}
          </div>
        )}
        
        {!user && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-8 md:mt-12 p-4 md:p-8 rounded-2xl md:rounded-3xl bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-purple-500/10 border border-purple-500/20 backdrop-blur-sm text-center"
          >
            <h3 className="text-lg md:text-2xl font-bold text-white mb-2">Создай своего персонажа</h3>
            <p className="text-zinc-400 mb-6">Зарегистрируйтесь, чтобы создавать уникальных AI-персонажей и общаться с ними</p>
            <Link href="/login" className="inline-flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-xl hover:from-purple-400 hover:to-pink-400 transition-all shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40">
              <Sparkles className="w-5 h-5" />
              Начать
            </Link>
          </motion.div>
        )}
      </div>
    </div>
  );
}