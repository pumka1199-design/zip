'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getProfilesByUser, deleteProfile as deleteProfileApi, Profile } from '@/lib/api-db';
import { useAuthStore } from '@/lib/store';
import { Plus, Edit, Trash2, User, Star, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import Image from 'next/image';

export default function MyProfiles() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    getProfilesByUser(user.id).then(setProfiles).catch(console.error);
  }, [user, router]);

  const handleDelete = async (id: string) => {
    if (!confirm('Удалить профиль?')) return;
    await deleteProfileApi(id);
    setProfiles(prev => prev.filter(p => p.id !== id));
  };

  const getGenderIcon = (gender: string) => {
    switch (gender?.toLowerCase()) {
      case 'мужской':
      case 'male':
        return '♂️';
      case 'женский':
      case 'female':
        return '♀️';
      default:
        return '⚧️';
    }
  };

  if (!user) return null;

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4"
        >
          <div>
            <h1 className="text-3xl md:text-4xl font-bold mb-2">
              <span className="bg-gradient-to-r from-white via-purple-200 to-pink-200 bg-clip-text text-transparent">
                Мои профили
              </span>
            </h1>
            <p className="text-zinc-400 flex items-center gap-2">
              <User className="w-4 h-4" />
              Укажите кто вы для общения с персонажами
            </p>
          </div>
          <Link 
            href="/my-profiles/new" 
            className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-semibold hover:from-purple-400 hover:to-pink-400 transition-all shadow-lg shadow-purple-500/25"
          >
            <Plus className="w-5 h-5" />
            <span>Создать</span>
          </Link>
        </motion.div>

        {profiles.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-20 rounded-3xl bg-gradient-to-b from-zinc-900/50 to-zinc-900/30 border border-zinc-800/50 backdrop-blur-sm"
          >
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
              <User className="w-12 h-12 text-zinc-600" />
            </div>
            <p className="text-xl text-zinc-400 mb-2">У вас пока нет профилей</p>
            <p className="text-zinc-500 mb-6">Создайте профиль, чтобы персонажи знали кто вы</p>
            <Link href="/my-profiles/new" className="inline-flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-semibold hover:from-purple-400 hover:to-pink-400 transition-all shadow-lg shadow-purple-500/25">
              <Plus className="w-5 h-5" />
              <span>Создать профиль</span>
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
            {profiles.map((profile, i) => (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05, duration: 0.4 }}
                key={profile.id}
                className="group"
              >
                <div className="relative h-full bg-[#111119] rounded-xl overflow-hidden border border-zinc-800/50 hover:border-purple-500/30 transition-all duration-300 shadow-lg hover:shadow-xl hover:shadow-purple-500/10">
                  {profile.isDefault === 1 && (
                    <div className="absolute top-2 right-2 z-10">
                      <div className="px-2 py-1 bg-amber-500/80 backdrop-blur-md rounded-full text-[10px] font-medium text-white flex items-center gap-1">
                        <Star className="w-3 h-3" />
                        Основной
                      </div>
                    </div>
                  )}
                  
                  <div className="aspect-[4/3] relative overflow-hidden">
                    {profile.avatar ? (
                      <Image src={profile.avatar} alt={profile.name} fill className="object-cover group-hover:scale-110 transition-transform duration-500" referrerPolicy="no-referrer" unoptimized={profile.avatar.startsWith('data:')} loading="lazy" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-900/50 to-pink-900/50">
                        <span className="text-6xl font-bold text-white/30">{profile.name.charAt(0).toUpperCase()}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-lg font-bold text-white truncate">
                        {profile.name}
                      </h3>
                      <span className="text-lg">{getGenderIcon(profile.gender)}</span>
                    </div>
                    
                    <p className="text-sm text-zinc-400 line-clamp-2 mb-4">
                      {profile.description || 'Без описания'}
                    </p>
                    
                    <div className="flex items-center gap-2">
                      <Link href={`/my-profiles/${profile.id}/edit`} className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-zinc-800/80 hover:bg-zinc-700/80 text-white rounded-lg text-sm font-medium transition-all border border-zinc-700/50">
                        <Edit className="w-4 h-4" />
                        Изменить
                      </Link>
                      <button onClick={() => handleDelete(profile.id)} className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-all border border-red-500/30">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
