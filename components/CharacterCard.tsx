'use client';

import { useMemo, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'motion/react';
import { MessageCircle, Heart, Info, Star, Zap, Shield, Flame, Snowflake, Sparkles, Users, User, Crown, MoreVertical, Share2, Flag, Check } from 'lucide-react';
import { Character, getUserById } from '@/lib/api-db';
import { formatCharacterText } from '@/lib/utils';
import { getTagStyle, parseTags, formatTag } from '@/lib/tags';

interface CharacterCardProps {
  char: Character;
  index?: number;
};

function MenuButton({ charId }: { charId: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [open]);

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/character/${charId}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative" ref={menuRef}>
      <button 
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(!open); }}
        className="text-zinc-500 hover:text-zinc-300 transition-colors p-1"
      >
        <MoreVertical className="w-4 h-4" />
      </button>
      {open && (
        <div className="absolute right-0 top-6 z-20 w-36 bg-zinc-800 border border-zinc-700 rounded-lg shadow-xl py-1">
          <button 
            onClick={handleShare}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-700 transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Share2 className="w-3.5 h-3.5" />}
            {copied ? 'Скопировано!' : 'Поделиться'}
          </button>
          <button 
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(false); }}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-700 transition-colors"
          >
            <Flag className="w-3.5 h-3.5" />
            Пожаловаться
          </button>
        </div>
      )}
    </div>
  );
}

export default function CharacterCard({ char, index = 0 }: CharacterCardProps) {
  const [username, setUsername] = useState<string>('');
  
  useEffect(() => {
    if (char.creatorId === 'system') {
      setUsername('@ai');
    } else {
      getUserById(char.creatorId).then(user => {
        setUsername(user ? `@${user.username}` : `@${char.creatorId.slice(0, 8)}`);
      });
    }
  }, [char.creatorId]);
  
  // Generate deterministic mock stats based on character ID
  const stats = useMemo(() => {
    // Simple hash function for deterministic values
    const hash = char.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return {
      views: (hash * 137) % 1000000 + 50000,
      rating: (hash * 7) % 30 + 70,
      likes: (hash * 43) % 2000 + 100,
    };
  }, [char.id]);
  const tags = parseTags(char.tags || '').slice(0, 3);
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
      className="group h-full"
    >
      <Link href={`/character/${char.id}`} className="block h-full">
        <div className="relative h-full flex flex-col bg-[#111119] rounded-xl overflow-hidden border border-zinc-800/50 hover:border-zinc-700/70 transition-all duration-300 shadow-lg hover:shadow-xl hover:shadow-purple-500/5">
          {/* Image section */}
          <div className="relative aspect-[4/5] overflow-hidden">
            {char.avatar ? (
              <Image 
                src={char.avatar} 
                alt={char.name} 
                fill
                className="object-cover"
                referrerPolicy="no-referrer"
                unoptimized={char.avatar.startsWith('data:')}
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-900/50 to-pink-900/50">
                <span className="text-6xl font-bold text-white/30">{char.name.charAt(0).toUpperCase()}</span>
              </div>
            )}
            
            {/* Info icon in top right */}
            <div className="absolute top-2 right-2">
              <div className="w-6 h-6 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center border border-white/10">
                <Info className="w-3.5 h-3.5 text-zinc-300" />
              </div>
            </div>
          </div>
          
          {/* Content below image */}
          <div className="p-2 md:p-3 flex flex-col flex-1">
            {/* Header row: Name + 3-dot menu */}
            <div className="flex items-center justify-between mb-1 relative">
              <h3 className="text-sm font-bold text-white truncate flex-1 pr-2 leading-none">
                {char.name}
              </h3>
              <MenuButton charId={char.id} />
            </div>
            
            {/* Username centered */}
            <p className="text-xs md:text-sm font-medium text-purple-300">
              {username}
            </p>
            
            {/* Description message */}
              <div 
                className="text-xs text-zinc-300 line-clamp-2 mb-3 mt-1 leading-tight [&_strong]:font-bold [&_em]:italic [&_.bg-amber-900\/30]:bg-amber-900/30 [&_.bg-amber-900\/30]:px-1 [&_.bg-amber-900\/30]:rounded"
                style={{ overflowWrap: 'anywhere' }}
                dangerouslySetInnerHTML={{ __html: formatCharacterText(char.description) }}
              />
            
            {/* Tags */}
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
            
            {/* Stats row - always at bottom */}
            <div className="flex items-center justify-center gap-4 text-[10px] md:text-xs text-white font-bold mt-auto pt-1">
              <div className="flex items-center justify-center gap-1.5 min-w-[3rem]">
                <MessageCircle className="w-3.5 h-3.5 text-blue-400" />
                <span>{stats.views >= 1000 ? `${(stats.views / 1000).toFixed(1)}k` : stats.views}</span>
              </div>
              
              <div className="flex items-center justify-center gap-1.5 min-w-[3rem]">
                <Heart className="w-3.5 h-3.5 text-pink-400" />
                <span>{stats.likes}</span>
              </div>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
