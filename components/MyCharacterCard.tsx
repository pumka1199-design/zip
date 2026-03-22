'use client';

import { useMemo, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'motion/react';
import { Heart, MessageCircle, Globe, Lock, Edit, Trash2, Sparkles, Users, Star, Zap, Shield, Flame, Crown, User as UserIcon } from 'lucide-react';
import { Character, getUserById } from '@/lib/api-db';
import { formatCharacterText } from '@/lib/utils';
import { getTagStyle, parseTags, formatTag } from '@/lib/tags';

interface MyCharacterCardProps {
  char: Character;
  index?: number;
  onDelete: (id: string) => void;
}

function CreatorName({ creatorId }: { creatorId: string }) {
  const [username, setUsername] = useState<string>('');
  
  useEffect(() => {
    if (creatorId === 'system') {
      setUsername('@ai');
    } else {
      getUserById(creatorId).then(u => {
        setUsername(u ? `@${u.username}` : '');
      });
    }
  }, [creatorId]);
  
  if (!username) return null;
  
  return (
    <span className="text-xs font-medium text-purple-300">{username}</span>
  );
}

export default function MyCharacterCard({ char, index = 0, onDelete }: MyCharacterCardProps) {
  const tags = parseTags(char.tags || '').slice(0, 3);
  
  const stats = useMemo(() => {
    const hash = char.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
    return {
      views: (hash * 137) % 1000000 + 50000,
      likes: (hash * 43) % 2000 + 100,
    };
  }, [char.id]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
      className="group h-full"
    >
      <Link href={`/character/${char.id}`} className="block h-full">
        <div className="relative h-full flex flex-col bg-[#111119] rounded-xl overflow-hidden border border-zinc-800/50 hover:border-zinc-700/70 transition-all duration-300 shadow-lg hover:shadow-xl hover:shadow-purple-500/5">
          {/* Public badge */}
          <div className="absolute top-2 right-2 z-10">
            <div className={`w-6 h-6 rounded-full backdrop-blur-sm flex items-center justify-center border border-white/10 ${char.isPublic ? 'bg-emerald-500/50' : 'bg-zinc-800/80'}`}>
              {char.isPublic ? <Globe className="w-3 h-3 text-white" /> : <Lock className="w-3 h-3 text-zinc-300" />}
            </div>
          </div>
          
          {/* Image */}
          <div className="relative aspect-[4/5] overflow-hidden">
            {char.avatar ? (
              <Image src={char.avatar} alt={char.name} fill className="object-cover" referrerPolicy="no-referrer" unoptimized={char.avatar.startsWith('data:')} loading="lazy" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-900/50 to-pink-900/50">
                <span className="text-6xl font-bold text-white/30">{char.name.charAt(0).toUpperCase()}</span>
              </div>
            )}
          </div>
          
          {/* Content */}
          <div className="p-2 md:p-3 flex flex-col flex-1">
            <h3 className="text-sm font-bold text-white truncate mb-0.5 leading-none">
              {char.name}
            </h3>
            
            <CreatorName creatorId={char.creatorId} />
            
            <div 
              className="text-xs text-zinc-400 line-clamp-2 mb-3 mt-1 leading-tight [&_strong]:font-bold [&_em]:italic [&_.bg-amber-900\/30]:bg-amber-900/30 [&_.bg-amber-900\/30]:px-1 [&_.bg-amber-900\/30]:rounded"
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
            
            {/* Stats */}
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
      
      {/* Action buttons overlay */}
      <div className="absolute bottom-2 left-2 right-2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity z-20">
        <Link 
          href={`/my-characters/${char.id}/edit`} 
          onClick={(e) => e.stopPropagation()}
          className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-zinc-900/90 hover:bg-zinc-800 text-white rounded-lg text-[10px] font-medium transition-all border border-zinc-700/50 backdrop-blur-sm"
        >
          <Edit className="w-3 h-3" />
          Изменить
        </Link>
        <button 
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDelete(char.id); }}
          className="p-1.5 bg-zinc-900/90 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 rounded-lg transition-all border border-zinc-700/50 hover:border-red-500/30 backdrop-blur-sm"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </motion.div>
  );
}
