import { 
  Sparkles, User, Users, Crown, Heart, Star, Zap, Shield, Flame, 
  Ghost, Sword, Skull, Bot, Sparkle, Cat, Moon, Bug
} from 'lucide-react';

export const TAG_CATEGORIES = {
  "gender": "⚤ Пол и количество",
  "origin": "🌍 Происхождение",
  "genre": "🎭 Жанр и сеттинг",
  "role": "❤️‍🩹 Роль и характер",
  "species": "🦄 Типажи и расы"
};

export const TAG_GROUPING = {
  "gender": ['male', 'female', 'nonbinary', 'multiple'],
  "origin": ['fictional', 'oc', 'game', 'anime', 'royalty', 'historical'],
  "genre": ['smut', 'magical', 'rpg', 'detective', 'horror', 'fantasy', 'survival', 'cyberpunk', 'humor', 'sci-fi', 'slice_of_life'],
  "role": ['dominant', 'submissive', 'malepov', 'fempov', 'tsundere', 'yandere'],
  "species": ['non-human', 'robot', 'alien', 'vampire', 'elf', 'demon', 'monster', 'undead']
};

export const TAG_COLORS: Record<string, { bg: string; text: string; border: string; icon: any }> = {
  male: { bg: 'bg-blue-500/40', text: 'text-blue-200', border: 'border-blue-500/30', icon: User },
  female: { bg: 'bg-pink-500/40', text: 'text-pink-200', border: 'border-pink-500/30', icon: Users },
  nonbinary: { bg: 'bg-violet-500/40', text: 'text-violet-200', border: 'border-violet-500/30', icon: Sparkles },
  multiple: { bg: 'bg-cyan-500/40', text: 'text-cyan-200', border: 'border-cyan-500/30', icon: Users },
  
  fictional: { bg: 'bg-indigo-500/40', text: 'text-indigo-200', border: 'border-indigo-500/30', icon: Star },
  oc: { bg: 'bg-amber-500/40', text: 'text-amber-200', border: 'border-amber-500/30', icon: Sword },
  game: { bg: 'bg-emerald-500/40', text: 'text-emerald-200', border: 'border-emerald-500/30', icon: Shield },
  anime: { bg: 'bg-rose-500/40', text: 'text-rose-200', border: 'border-rose-500/30', icon: Sparkle },
  royalty: { bg: 'bg-yellow-500/40', text: 'text-yellow-200', border: 'border-yellow-500/30', icon: Crown },
  historical: { bg: 'bg-orange-500/40', text: 'text-orange-200', border: 'border-orange-500/30', icon: Skull },
  
  smut: { bg: 'bg-red-500/40', text: 'text-red-200', border: 'border-red-500/30', icon: Heart },
  magical: { bg: 'bg-purple-500/40', text: 'text-purple-200', border: 'border-purple-500/30', icon: Sparkles },
  rpg: { bg: 'bg-emerald-500/40', text: 'text-emerald-200', border: 'border-emerald-500/30', icon: Sword },
  detective: { bg: 'bg-blue-500/40', text: 'text-blue-200', border: 'border-blue-500/30', icon: Sparkle },
  horror: { bg: 'bg-red-500/40', text: 'text-red-200', border: 'border-red-500/30', icon: Skull },
  fantasy: { bg: 'bg-violet-500/40', text: 'text-violet-200', border: 'border-violet-500/30', icon: Zap },
  survival: { bg: 'bg-green-500/40', text: 'text-green-200', border: 'border-green-500/30', icon: Shield },
  cyberpunk: { bg: 'bg-cyan-500/40', text: 'text-cyan-200', border: 'border-cyan-500/30', icon: Bot },
  humor: { bg: 'bg-yellow-500/40', text: 'text-yellow-200', border: 'border-yellow-500/30', icon: Sparkle },
  'sci-fi': { bg: 'bg-blue-500/40', text: 'text-blue-200', border: 'border-blue-500/30', icon: Sparkles },
  slice_of_life: { bg: 'bg-pink-500/40', text: 'text-pink-200', border: 'border-pink-500/30', icon: Moon },
  
  dominant: { bg: 'bg-amber-500/40', text: 'text-amber-200', border: 'border-amber-500/30', icon: Crown },
  submissive: { bg: 'bg-teal-500/40', text: 'text-teal-200', border: 'border-teal-500/30', icon: Heart },
  malepov: { bg: 'bg-blue-500/40', text: 'text-blue-200', border: 'border-blue-500/30', icon: User },
  fempov: { bg: 'bg-pink-500/40', text: 'text-pink-200', border: 'border-pink-500/30', icon: Users },
  tsundere: { bg: 'bg-rose-500/40', text: 'text-rose-200', border: 'border-rose-500/30', icon: Heart },
  yandere: { bg: 'bg-red-500/40', text: 'text-red-200', border: 'border-red-500/30', icon: Ghost },
  
  'non-human': { bg: 'bg-purple-500/40', text: 'text-purple-200', border: 'border-purple-500/30', icon: Sparkle },
  robot: { bg: 'bg-cyan-500/40', text: 'text-cyan-200', border: 'border-cyan-500/30', icon: Bot },
  alien: { bg: 'bg-green-500/40', text: 'text-green-200', border: 'border-green-500/30', icon: Bug },
  vampire: { bg: 'bg-red-500/40', text: 'text-red-200', border: 'border-red-500/30', icon: Moon },
  elf: { bg: 'bg-emerald-500/40', text: 'text-emerald-200', border: 'border-emerald-500/30', icon: Sparkle },
  demon: { bg: 'bg-orange-500/40', text: 'text-orange-200', border: 'border-orange-500/30', icon: Flame },
  monster: { bg: 'bg-orange-500/40', text: 'text-orange-200', border: 'border-orange-500/30', icon: Cat },
  undead: { bg: 'bg-violet-500/40', text: 'text-violet-200', border: 'border-violet-500/30', icon: Ghost },
};

export const ALL_TAGS = Object.values(TAG_GROUPING).flat();

export function getTagStyle(tag: string): { bg: string; text: string; border: string; icon: any } {
  const tagLower = tag.toLowerCase().trim();
  return TAG_COLORS[tagLower] || { 
    bg: 'bg-indigo-500/50', 
    text: 'text-indigo-200', 
    border: 'border-indigo-500/40',
    icon: Sparkles 
  };
}

export function parseTags(tagsString: string): string[] {
  if (!tagsString) return [];
  return tagsString.split(',').map(t => t.trim().toLowerCase()).filter(Boolean);
}

export function formatTag(tag: string): string {
  return tag.replace(/_/g, ' ');
}
