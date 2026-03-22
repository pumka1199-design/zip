'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getApiKeysByUser, addApiKey as addKeyApi, deleteApiKey as deleteKeyApi, ApiKey, getProfilesByUser, getDefaultProfile, getDB, Profile, setDefaultProfile as setDefaultProfileApi } from '@/lib/api-db';
import { useAuthStore, useSettingsStore } from '@/lib/store';
import { v4 as uuidv4 } from 'uuid';
import { Key, Plus, Trash2, Check, Settings, User, Zap, Shield, Loader2, ExternalLink, Edit2, Star, Sparkles } from 'lucide-react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'motion/react';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<'profile' | 'model' | 'keys'>('profile');
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyValue, setNewKeyValue] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState('');
  const [temperature, setTemperature] = useState(0.9);
  const [maxTokens, setMaxTokens] = useState(4000);
  const [memoryDepth, setMemoryDepth] = useState(20);
  const [nsfwMode, setNsfwMode] = useState(false);
  
  // Game profiles state
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  
  // Form state
  const [formName, setFormName] = useState('');
  const [formGender, setFormGender] = useState('');
  const [formDescription, setFormDescription] = useState('');
  
  const { user } = useAuthStore();
  const { selectedApiKeyId, setApiKeyId, selectedModel, setModel } = useSettingsStore();
  const router = useRouter();

  const models = [
    { id: 'gemini-2.5-flash', name: '2.5 Flash', description: 'Быстрая', gradient: 'from-yellow-500 to-orange-500' },
    { id: 'gemini-3-flash-preview', name: '3.0 Flash', description: 'Баланс', gradient: 'from-blue-500 to-cyan-500' },
    { id: 'gemini-3.1-flash-lite-preview', name: '3.0 Pro', description: 'Умная', gradient: 'from-purple-500 to-pink-500' },
  ];

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    getApiKeysByUser(user.id).then(setApiKeys).catch(console.error);
    loadProfiles();
  }, [user, router]);

  const loadProfiles = () => {
    if (!user) return;
    getProfilesByUser(user.id).then(setProfiles).catch(console.error);
  };

  const handleAddKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!newKeyName || !newKeyValue) { setError('Заполните все поля.'); return; }
    if (!user) return;
    const newKey: ApiKey = { id: uuidv4(), name: newKeyName, key: newKeyValue, userId: user.id, createdAt: Date.now() };
    await addKeyApi(newKey);
    setApiKeys(prev => [newKey, ...prev]);
    setNewKeyName('');
    setNewKeyValue('');
    setIsAdding(false);
    if (apiKeys.length === 0) setApiKeyId(newKey.id);
  };

  const handleDeleteKey = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Удалить ключ?')) return;
    await deleteKeyApi(id);
    setApiKeys(prev => prev.filter(k => k.id !== id));
    if (selectedApiKeyId === id) setApiKeyId(null);
  };

  const handleSelectKey = (id: string) => {
    setApiKeyId(id);
  };

  const handleSetDefault = async (profile: Profile) => {
    if (!user) return;
    await setDefaultProfileApi(profile.id, user.id);
    loadProfiles();
  };

  const handleDeleteProfile = async (id: string) => {
    if (!confirm('Удалить профиль?')) return;
    const db = await getDB();
    if (db) {
      await db.transaction('profiles', 'readwrite').store.delete(id);
    }
    loadProfiles();
  };

  const handleEditProfile = (profile: Profile) => {
    setEditingProfile(profile);
    setFormName(profile.name);
    setFormGender(profile.gender);
    setFormDescription(profile.description);
    setIsCreating(true);
  };

  const handleNewProfile = () => {
    if (profiles.length >= 10) {
      setError('Максимум 10 профилей');
      return;
    }
    setEditingProfile(null);
    setFormName('');
    setFormGender('');
    setFormDescription('');
    setIsCreating(true);
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    if (!formName) {
      setError('Укажите имя профиля');
      return;
    }
    
    setIsSavingProfile(true);
    setError('');
    
    try {
      const db = await getDB();
      if (!db) return;
      
      const profile: Profile = {
        id: editingProfile?.id || uuidv4(),
        userId: user.id,
        name: formName,
        gender: formGender,
        description: formDescription,
        avatar: '',
        isDefault: editingProfile?.isDefault || (profiles.length === 0 ? 1 : 0),
        createdAt: editingProfile?.createdAt || Date.now(),
      };
      
      const tx = db.transaction('profiles', 'readwrite');
      if (editingProfile) {
        await tx.store.put(profile);
      } else {
        await tx.store.add(profile);
      }
      await tx.done;
      
      setIsCreating(false);
      setEditingProfile(null);
      loadProfiles();
    } catch (err) {
      console.error(err);
      setError('Ошибка сохранения');
    } finally {
      setIsSavingProfile(false);
    }
  };

  if (!user) return null;

  const getGenderIcon = (gender: string) => {
    switch (gender?.toLowerCase()) {
      case 'мужской': return '♂️';
      case 'женский': return '♀️';
      default: return '⚧️';
    }
  };

  return (
    <div className="min-h-screen p-2.5 md:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
              className="mb-4 md:mb-8"
        >
          <h1 className="text-xl md:text-4xl font-bold mb-1 md:mb-2">
            <span className="bg-gradient-to-r from-white via-purple-200 to-pink-200 bg-clip-text text-transparent">
              Настройки
            </span>
          </h1>
          <p className="text-zinc-400 text-xs md:text-base flex items-center gap-2">
            <Settings className="w-3 h-3 md:w-4 md:h-4" />
            Управляйте вашим профилем и настройками
          </p>
        </motion.div>
        
        <div className="flex gap-1 mb-4 md:mb-8">
          <button
            onClick={() => setActiveTab('profile')}
            className={`px-3 py-2 md:px-6 md:py-3 rounded-lg md:rounded-xl text-xs md:text-sm font-medium transition-all cursor-pointer ${
              activeTab === 'profile' 
                ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg' 
                : 'bg-zinc-800/50 text-zinc-400 hover:text-white hover:bg-zinc-700/50 border border-zinc-700/50'
            }`}
          >
            Профиль
          </button>
          <button
            onClick={() => setActiveTab('model')}
            className={`px-3 py-2 md:px-6 md:py-3 rounded-lg md:rounded-xl text-xs md:text-sm font-medium transition-all cursor-pointer ${
              activeTab === 'model' 
                ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg' 
                : 'bg-zinc-800/50 text-zinc-400 hover:text-white hover:bg-zinc-700/50 border border-zinc-700/50'
            }`}
          >
            Модель
          </button>
          <button
            onClick={() => setActiveTab('keys')}
            className={`px-3 py-2 md:px-6 md:py-3 rounded-lg md:rounded-xl text-xs md:text-sm font-medium transition-all cursor-pointer ${
              activeTab === 'keys' 
                ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg' 
                : 'bg-zinc-800/50 text-zinc-400 hover:text-white hover:bg-zinc-700/50 border border-zinc-700/50'
            }`}
          >
            Ключи
          </button>
        </div>

        <div>
          {activeTab === 'profile' && (
            <div className="space-y-6">
              {isCreating ? (
                   <div className="p-4 md:p-6 rounded-xl md:rounded-2xl bg-gradient-to-br from-emerald-500/5 to-zinc-900/80 border border-emerald-500/20 backdrop-blur-sm">
                    <div className="flex justify-between items-center mb-4 md:mb-6">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      <User className="w-5 h-5 text-emerald-400" />
                      {editingProfile ? 'Редактировать профиль' : 'Новый профиль'}
                    </h2>
                    <button 
                      onClick={() => { setIsCreating(false); setEditingProfile(null); }}
                      className="text-zinc-400 hover:text-white text-sm"
                    >
                      Отмена
                    </button>
                  </div>
                  
                  {error && (
                    <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm">
                      {error}
                    </div>
                  )}

                  <div className="space-y-4 md:space-y-5">
                    <div>
                      <label className="block text-sm font-medium text-zinc-400 mb-2">
                        Имя в игре *
                      </label>
                        <input
                          type="text"
                          value={formName}
                          onChange={(e) => setFormName(e.target.value)}
                          placeholder="Как вас зовут в игре?"
                          className="w-full px-3 py-2 md:px-4 md:py-3 bg-zinc-900/80 border border-zinc-700/50 rounded-lg md:rounded-xl text-sm md:text-base text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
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
                            onClick={() => setFormGender(g)}
                            className={`flex-1 py-2 md:py-3 rounded-lg md:rounded-xl font-medium transition-all ${
                              formGender === g 
                                ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-500/50' 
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
                          value={formDescription}
                          onChange={(e) => setFormDescription(e.target.value)}
                          placeholder="Расскажите о себе: ваш характер, интересы..."
                          rows={3}
                          className="w-full px-3 py-2 md:px-4 md:py-3 bg-zinc-900/80 border border-zinc-700/50 rounded-lg md:rounded-xl text-sm md:text-base text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 resize-none"
                      />
                    </div>

                    <button
                      onClick={handleSaveProfile}
                      disabled={isSavingProfile}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 md:px-6 md:py-4 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-lg md:rounded-xl text-sm md:text-base font-semibold hover:from-emerald-400 hover:to-teal-400 transition-all shadow-lg shadow-emerald-500/25 disabled:opacity-50"
                    >
                      <Check className="w-5 h-5" />
                      {isSavingProfile ? 'Сохранение...' : 'Сохранить'}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="p-4 md:p-6 rounded-xl md:rounded-2xl bg-gradient-to-br from-emerald-500/5 to-zinc-900/80 border border-emerald-500/20 backdrop-blur-sm">
                    <div className="flex justify-between items-center mb-6">
                      <div>
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                          <User className="w-5 h-5 text-emerald-400" />
                          Мои игровые профили
                        </h2>
                        <p className="text-sm text-zinc-500 mt-1">Создайте несколько профилей для разных персонажей (макс. 10)</p>
                      </div>
                      <button 
                        onClick={handleNewProfile}
                        disabled={profiles.length >= 10}
                        className="flex items-center space-x-2 px-3 py-1.5 md:px-4 md:py-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-lg md:rounded-xl text-sm md:text-base font-medium hover:from-emerald-400 hover:to-teal-400 transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Создать</span>
                      </button>
                    </div>
                    
                    {profiles.length === 0 ? (
                      <div className="text-center py-8 md:py-12 rounded-lg md:rounded-xl bg-zinc-900/50 border border-zinc-800/30">
                        <div className="w-12 h-12 md:w-16 md:h-16 mx-auto mb-3 md:mb-4 rounded-full bg-gradient-to-br from-emerald-500/20 to-teal-500/20 flex items-center justify-center">
                          <User className="w-6 h-6 md:w-8 md:h-8 text-zinc-600" />
                        </div>
                        <p className="text-zinc-400 mb-3 md:mb-4 text-sm md:text-base">У вас пока нет игровых профилей</p>
                        <p className="text-xs text-zinc-500">Создайте профиль, чтобы персонажи знали кто вы</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {profiles.map((profile) => (
                          <div 
                            key={profile.id} 
                            onClick={() => profile.isDefault !== 1 && handleSetDefault(profile)}
                            className={`p-4 rounded-xl border transition-all cursor-pointer ${
                              profile.isDefault === 1 
                                ? 'bg-emerald-500/5 border-emerald-500/30' 
                                : 'bg-zinc-900/50 border-zinc-700/50 hover:border-zinc-600 hover:bg-emerald-500/5'
                            }`}
                          >
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <span className="text-lg md:text-2xl">{getGenderIcon(profile.gender)}</span>
                                <div>
                                  <h3 className="font-bold text-white">{profile.name}</h3>
                                  {profile.isDefault === 1 && (
                                    <span className="text-xs text-emerald-400 flex items-center gap-1">
                                      <Star className="w-3 h-3" />
                                      Активен
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                <button 
                                  onClick={(e) => { e.stopPropagation(); handleEditProfile(profile); }}
                                  className="p-2 text-zinc-500 hover:text-white hover:bg-zinc-700/50 rounded-lg transition-all"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button 
                                  onClick={(e) => { e.stopPropagation(); handleDeleteProfile(profile.id); }}
                                  className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                            <p className="text-sm text-zinc-400 line-clamp-2">
                              {profile.description || 'Без описания'}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'model' && (
            <div className="space-y-6">
              <div className="p-4 md:p-6 rounded-xl md:rounded-2xl bg-gradient-to-br from-zinc-800/50 to-zinc-900/50 border border-zinc-700/30 backdrop-blur-sm">
                <h2 className="text-base md:text-lg font-bold text-white mb-3 md:mb-4 flex items-center gap-2">
                  <Zap className="w-4 h-4 md:w-5 md:h-5 text-yellow-400" />
                  Выбор модели ИИ
                </h2>
                <div className="grid grid-cols-3 md:grid-cols-3 gap-2 md:gap-4">
                  {models.map((model) => (
                    <button
                      key={model.id}
                      onClick={() => setModel(model.id)}
                      className={`p-3 md:p-5 rounded-lg md:rounded-xl border transition-all duration-150 text-left relative overflow-hidden ${
                        selectedModel === model.id 
                          ? 'border-purple-500 bg-purple-500/10' 
                          : 'border-zinc-700/50 bg-zinc-900/50 hover:border-zinc-600'
                      }`}
                    >
                      {selectedModel === model.id && (
                        <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-transparent to-purple-500/20 rounded-bl-full" />
                      )}
                      <div className={`w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl bg-gradient-to-br ${model.gradient} flex items-center justify-center mb-2 md:mb-3 shadow-lg`}>
                        <Zap className="w-4 h-4 md:w-5 md:h-5 text-white" />
                      </div>
                      <div className="font-bold text-white text-xs md:text-base mb-0.5 md:mb-1">{model.name}</div>
                      <div className="text-[10px] md:text-xs text-zinc-500">{model.description}</div>
                      {selectedModel === model.id && (
                        <div className="absolute top-3 right-3">
                          <Check className="w-4 h-4 md:w-5 md:h-5 text-purple-400" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 md:p-6 rounded-xl md:rounded-2xl bg-gradient-to-br from-zinc-800/50 to-zinc-900/50 border border-zinc-700/30 backdrop-blur-sm">
                <h3 className="text-base md:text-lg font-bold text-white mb-4 md:mb-6 flex items-center gap-2">
                  <Settings className="w-4 h-4 md:w-5 md:h-5 text-purple-400" />
                  Параметры генерации
                </h3>
                
                <div className="space-y-6">
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm text-zinc-400">Температура</span>
                      <span className="text-sm font-medium text-purple-400">{temperature}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="0.1"
                      value={temperature}
                      onChange={(e) => setTemperature(parseFloat(e.target.value))}
                      className="w-full h-2 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                    />
                  </div>
                  
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm text-zinc-400">Макс. токенов</span>
                      <span className="text-sm font-medium text-purple-400">{maxTokens}</span>
                    </div>
                    <input
                      type="range"
                      min="100"
                      max="8000"
                      step="100"
                      value={maxTokens}
                      onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                      className="w-full h-2 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                    />
                  </div>
                  
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm text-zinc-400">Глубина памяти</span>
                      <span className="text-sm font-medium text-emerald-400">{memoryDepth}</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="50"
                      value={memoryDepth}
                      onChange={(e) => setMemoryDepth(parseInt(e.target.value))}
                      className="w-full h-2 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                    />
                  </div>
                </div>
              </div>

              <div className="p-4 md:p-6 rounded-xl md:rounded-2xl bg-gradient-to-br from-red-500/5 to-zinc-800/50 border border-red-500/20 backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 md:space-x-4">
                    <div className="w-9 h-9 md:w-12 md:h-12 bg-red-500/20 rounded-lg md:rounded-xl flex items-center justify-center">
                      <Shield className="w-4 h-4 md:w-6 md:h-6 text-red-400" />
                    </div>
                    <div>
                      <p className="font-bold text-white text-sm md:text-base">NSFW Режим</p>
                      <p className="text-[10px] md:text-xs text-zinc-500">Отключить фильтры контента</p>
                    </div>
                  </div>
                    <button
                      onClick={() => setNsfwMode(!nsfwMode)}
                      className={`w-11 h-6 md:w-14 md:h-7 rounded-full relative transition-colors ${nsfwMode ? 'bg-red-500' : 'bg-zinc-700'}`}
                    >
                      <div className={`absolute top-0.5 w-5 h-5 md:w-5 md:h-5 bg-white rounded-full transition-all shadow-lg ${nsfwMode ? 'right-0.5' : 'left-0.5'}`} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'keys' && (
            <div className="space-y-6">
              <div className="p-4 md:p-6 rounded-xl md:rounded-2xl bg-gradient-to-br from-blue-500/5 to-zinc-800/50 border border-blue-500/20 backdrop-blur-sm">
                  <div className="flex items-start space-x-3 md:space-x-4">
                    <div className="w-9 h-9 md:w-12 md:h-12 bg-blue-500/20 rounded-lg md:rounded-xl flex items-center justify-center flex-shrink-0">
                      <Key className="w-4 h-4 md:w-6 md:h-6 text-blue-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-sm md:text-lg mb-1">API Ключи Google Gemini</h3>
                      <p className="text-xs md:text-sm text-zinc-400 mb-3">Добавьте свой API ключ для отсутствия лимитов и лучшей производительности.</p>
                    <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="inline-flex items-center space-x-2 text-blue-400 hover:text-blue-300 text-sm font-medium">
                      <span>Получить ключ</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>

              <div className="p-4 md:p-6 rounded-xl md:rounded-2xl bg-gradient-to-br from-zinc-800/50 to-zinc-900/50 border border-zinc-700/30 backdrop-blur-sm">
                <h3 className="text-xs md:text-sm font-semibold uppercase tracking-wider text-zinc-500 mb-3 md:mb-4">Ваши ключи</h3>
                <div className="space-y-3">
                  {apiKeys.map((key) => (
                    <div 
                      key={key.id} 
                      onClick={() => handleSelectKey(key.id)}
                      className={`flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer ${selectedApiKeyId === key.id ? 'bg-purple-500/5 border-purple-500/30' : 'bg-zinc-900/50 border-zinc-700/50 hover:border-zinc-600 hover:bg-purple-500/5'}`}
                    >
                      <div className="flex items-center space-x-3 md:space-x-4">
                        <div className="w-8 h-8 md:w-10 md:h-10 bg-zinc-800 rounded-lg md:rounded-xl flex items-center justify-center">
                          <Key className="w-4 h-4 md:w-5 md:h-5 text-zinc-400" />
                        </div>
                        <div>
                          <p className="font-medium text-white">{key.name}</p>
                          <p className="text-xs text-zinc-500 font-mono">****{key.key.slice(-4)}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        {selectedApiKeyId === key.id && (
                          <div className="px-3 py-1 bg-emerald-500/20 rounded-full text-xs font-medium text-emerald-400 flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            Активен
                          </div>
                        )}
                        <button onClick={(e) => handleDeleteKey(key.id, e)} className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {!isAdding ? (
                  <button onClick={() => setIsAdding(true)} className="w-full p-3 md:p-4 rounded-lg md:rounded-xl border-2 border-dashed border-zinc-700/50 text-zinc-400 hover:text-white hover:border-zinc-600 transition-all flex items-center justify-center space-x-2">
                    <Plus className="w-4 h-4 md:w-5 md:h-5" />
                  <span>Добавить ключ</span>
                </button>
              ) : (
                <div className="p-4 md:p-6 rounded-xl md:rounded-2xl bg-gradient-to-br from-zinc-800/50 to-zinc-900/50 border border-zinc-700/30 backdrop-blur-sm">
                  <h3 className="font-bold text-white mb-3 md:mb-4">Новый API ключ</h3>
                  <form onSubmit={handleAddKey} className="space-y-4">
                    {error && <p className="text-red-400 text-sm">{error}</p>}
                    <input
                      type="text"
                      value={newKeyName}
                      onChange={(e) => setNewKeyName(e.target.value)}
                      placeholder="Название ключа..."
                      className="w-full bg-zinc-900/50 border border-zinc-700/50 rounded-lg md:rounded-xl px-3 py-2 md:px-4 md:py-3 text-sm md:text-base text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                    <input
                      type="password"
                      value={newKeyValue}
                      onChange={(e) => setNewKeyValue(e.target.value)}
                      placeholder="API Key..."
                      className="w-full bg-zinc-900/50 border border-zinc-700/50 rounded-lg md:rounded-xl px-3 py-2 md:px-4 md:py-3 text-sm md:text-base text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                    <div className="flex gap-2 md:gap-3">
                      <button type="submit" className="flex-1 py-2 md:py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg md:rounded-xl text-sm md:text-base font-medium hover:from-purple-400 hover:to-pink-400 transition-all">
                        Добавить
                      </button>
                      <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-2 md:px-6 md:py-3 bg-zinc-800 text-zinc-400 rounded-lg md:rounded-xl text-sm md:text-base hover:bg-zinc-700 transition-all">
                        Отмена
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
