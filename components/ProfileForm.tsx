'use client';

import { useState, useEffect, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { getDB, Profile, getProfile, putProfile, addProfile, setDefaultProfile } from '@/lib/api-db';
import { useAuthStore } from '@/lib/store';
import { ArrowLeft, User, Save, Sparkles, Star } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'motion/react';
import { v4 as uuidv4 } from 'uuid';

interface ProfileFormProps {
  initialData?: Profile;
  isEditing?: boolean;
}

export function ProfileForm({ initialData, isEditing = false }: ProfileFormProps) {
  const [name, setName] = useState(initialData?.name || '');
  const [gender, setGender] = useState(initialData?.gender || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [avatar, setAvatar] = useState(initialData?.avatar || '');
  const [isDefault, setIsDefault] = useState(initialData?.isDefault === 1);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const router = useRouter();
  const { user } = useAuthStore();

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatar(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    if (!name) {
      setError('Имя профиля обязательно');
      return;
    }

    setIsSaving(true);
    try {
      const db = await getDB();
      if (!db || !user) return;

      const profile: Profile = {
        id: initialData?.id || uuidv4(),
        userId: user.id,
        name,
        gender,
        description,
        avatar,
        isDefault: isDefault ? 1 : 0,
        createdAt: initialData?.createdAt || Date.now(),
      };

      const tx = db.transaction('profiles', 'readwrite');
      if (isEditing) {
        await tx.store.put(profile);
      } else {
        await tx.store.add(profile);
      }
      await tx.done;

      if (isDefault) {
        await setDefaultProfile(profile.id, user.id);
      }

      router.push('/my-profiles');
    } catch (err) {
      console.error(err);
      setError('Ошибка сохранения профиля');
    } finally {
      setIsSaving(false);
    }
  };

  if (!user) return null;

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Link href="/my-profiles" className="inline-flex items-center text-sm text-zinc-400 hover:text-white transition-colors mb-4">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Назад к профилям
          </Link>
          <h1 className="text-3xl md:text-4xl font-bold">
            <span className="bg-gradient-to-r from-white via-purple-200 to-pink-200 bg-clip-text text-transparent">
              {isEditing ? 'Редактировать профиль' : 'Создать профиль'}
            </span>
          </h1>
          <p className="text-zinc-400 mt-2 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-400" />
            Расскажите кто вы для персонажей
          </p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {/* Avatar section */}
          <div className="md:col-span-1">
            <div className="relative aspect-square rounded-2xl overflow-hidden border-2 border-zinc-700/50 bg-zinc-900/50">
              {avatar ? (
                <Image src={avatar} alt="Avatar" fill className="object-cover" unoptimized={avatar.startsWith('data:')} />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-900/30 to-pink-900/30">
                  <User className="w-16 h-16 text-zinc-600" />
                </div>
              )}
            </div>
            <label className="mt-4 flex items-center justify-center gap-2 px-4 py-3 bg-zinc-800/80 hover:bg-zinc-700/80 text-white rounded-xl cursor-pointer transition-all border border-zinc-700/50">
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              Загрузить фото
            </label>
          </div>

          {/* Form section */}
          <div className="md:col-span-2 space-y-4">
            {error && (
              <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-2">
                Имя в игре *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Как вас зовут?"
                className="w-full px-4 py-3 bg-zinc-900/80 border border-zinc-700/50 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-2">
                Пол
              </label>
              <div className="flex gap-3">
                {['Мужской', 'Женский', 'Другой'].map((g) => (
                  <button
                    key={g}
                    onClick={() => setGender(g)}
                    className={`flex-1 py-3 rounded-xl font-medium transition-all ${
                      gender === g 
                        ? 'bg-purple-500/30 text-purple-300 border border-purple-500/50' 
                        : 'bg-zinc-900/80 text-zinc-400 border border-zinc-700/50 hover:border-zinc-600/50'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-2">
                Описание себя
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Расскажите о себе: ваш характер, интересы, как вы общаетесь..."
                rows={6}
                className="w-full px-4 py-3 bg-zinc-900/80 border border-zinc-700/50 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 resize-none"
              />
              <div className="flex justify-end mt-1">
                <span className="text-xs text-zinc-500">{description.length} символов</span>
              </div>
            </div>

            <label className="flex items-center gap-3 p-4 bg-zinc-900/50 rounded-xl border border-zinc-700/30 cursor-pointer">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="w-5 h-5 rounded bg-zinc-800 border-zinc-600 text-purple-500 focus:ring-purple-500/50"
              />
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-400" />
                <span className="text-sm text-zinc-300">Основной профиль</span>
              </div>
              <span className="text-xs text-zinc-500 ml-auto">Использовать по умолчанию</span>
            </label>

            <button
              onClick={handleSubmit}
              disabled={isSaving}
              className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-semibold hover:from-purple-400 hover:to-pink-400 transition-all shadow-lg shadow-purple-500/25 disabled:opacity-50"
            >
              <Save className="w-5 h-5" />
              {isSaving ? 'Сохранение...' : 'Сохранить профиль'}
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
