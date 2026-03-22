'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getDB, Profile } from '@/lib/api-db';
import { useAuthStore } from '@/lib/store';
import { ProfileForm } from '@/components/ProfileForm';

export default function EditProfilePage() {
  const { id } = useParams();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    async function loadProfile() {
      if (!id || typeof id !== 'string') return;
      const db = await getDB();
      if (!db) return;
      
      const tx = db.transaction('profiles', 'readonly');
      const p = await tx.store.get(id);
      
      if (!p) {
        setLoading(false);
        return;
      }
      if (p.userId !== user?.id) {
        router.push('/my-profiles');
        return;
      }
      setProfile(p);
      setLoading(false);
    }
    
    if (user) {
      loadProfile();
    }
  }, [id, user, router]);

  if (loading) {
    return <div className="flex items-center justify-center min-h-[50vh] text-zinc-500">Загрузка...</div>;
  }

  if (!profile) {
    return <div className="text-center py-20 text-zinc-500">Профиль не найден.</div>;
  }

  return <ProfileForm initialData={profile} isEditing />;
}
